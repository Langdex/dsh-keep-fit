/**
 * 版本与更新检查。
 *
 * 两件事：
 * - 读自己的 package.json（插件在运行时的 src/scripts 目录里就有一份），
 *   拿到包名、版本、仓库、许可，界面顶部与「关于」都从这里取，绝不手写重复一份；
 * - 查 GitHub 仓库的 tag，和当前版本比一下，告诉用户有没有新版。
 *
 * 网络请求放在 Host 而不是浏览器：GitHub API 对浏览器有 CORS 与限流限制，
 * Host 侧走 Node 的 fetch 没有这些麻烦，也能设置超时，失败时只报错不崩。
 */

import { nowIso } from '../shared/time'
import { DEFAULT_LOCALE, isLocale, tr } from '../shared/i18n'
import type { Locale } from '../shared/i18n'

export interface PluginMeta {
  name: string
  version: string
  description: string
  license: string
  repository: string
}

/** 兜底值：读不到 package.json 时也能把界面撑起来。 */
const FALLBACK: PluginMeta = {
  name: '@langdex/dsh-keep-fit',
  version: '0.0.0',
  description: '健身打卡：每日训练计划、模板复用、日/周/月与训练项目统计，支持导出 Markdown。',
  license: 'MIT',
  repository: 'Langdex/dsh-keep-fit',
}

/** 从 package.json 的 repository 字段里抠出 `owner/name`，兼容字符串与对象两种写法。 */
function repositoryOf(raw: unknown): string {
  const value =
    typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && typeof (raw as { url?: string }).url === 'string'
        ? (raw as { url: string }).url
        : ''
  if (!value) return FALLBACK.repository
  return String(value)
    .replace(/^git\+/, '')
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/^git@github\.com:/i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '')
}

export function readPluginMeta(text: string): PluginMeta {
  try {
    const pkg = JSON.parse(text) as Record<string, unknown>
    return {
      name: typeof pkg.name === 'string' && pkg.name ? pkg.name : FALLBACK.name,
      version: typeof pkg.version === 'string' && pkg.version ? pkg.version : FALLBACK.version,
      description: typeof pkg.description === 'string' && pkg.description ? pkg.description : FALLBACK.description,
      license: typeof pkg.license === 'string' && pkg.license ? pkg.license : FALLBACK.license,
      repository: repositoryOf(pkg.repository),
    }
  } catch {
    return { ...FALLBACK }
  }
}

export function fallbackMeta(): PluginMeta {
  return { ...FALLBACK }
}

export interface UpdateResult {
  ok: boolean
  current: string
  latest: string
  hasUpdate: boolean
  url: string
  checkedAt: string
  error?: string
}

/** 只比较到第三段（1.2.3）；预发布后缀当 0 处理，够插件用。 */
export function compareVersion(a: string, b: string): number {
  const parse = (value: string): number[] =>
    String(value)
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part.replace(/[^0-9].*$/, ''), 10)
        return Number.isFinite(n) ? n : 0
      })
  const left = parse(a)
  const right = parse(b)
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0)
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}

/** 从 tag 列表里挑最大版本；都解析不出返回空串。 */
export function pickLatest(tags: string[]): string {
  let best = ''
  for (const tag of tags) {
    const clean = String(tag || '').replace(/^v/i, '').trim()
    if (!/^\d+(\.\d+)*$/.test(clean)) continue
    if (!best || compareVersion(clean, best) > 0) best = clean
  }
  return best
}

/**
 * 查 GitHub tag：GET /repos/<repo>/tags。
 * - 没网、超时、仓库不存在、被限流，都返回 ok:false + error，不抛给上层；
 * - 仓库还没有 tag（刚建的空仓库）返回 ok:true + latest:''，表示“没有可比的版本”。
 */
export async function checkUpdate(repo: string, current: string, locale: Locale = DEFAULT_LOCALE, timeoutMs = 8000): Promise<UpdateResult> {
  const t = (text: string, params?: Record<string, string | number>) => tr(isLocale(locale) ? locale : DEFAULT_LOCALE, text, params)
  const url = `https://github.com/${repo}/releases`
  const base: UpdateResult = { ok: false, current, latest: '', hasUpdate: false, url, checkedAt: nowIso() }
  if (!repo) return { ...base, error: t('没有配置仓库地址') }
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/tags?per_page=30`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'dsh-keep-fit-update-check' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (response.status === 404) return { ...base, error: t('仓库不存在或还是私有的') }
    if (response.status === 403) return { ...base, error: t('GitHub 接口限流了，过一会儿再试') }
    if (!response.ok) return { ...base, error: t('GitHub 返回 HTTP {status}', { status: response.status }) }
    const list = (await response.json()) as Array<{ name?: string }>
    if (!Array.isArray(list) || list.length === 0) return { ...base, ok: true, latest: '' }
    const latest = pickLatest(list.map((item) => String(item?.name || '')))
    if (!latest) return { ...base, ok: true, latest: '' }
    return { ...base, ok: true, latest, hasUpdate: compareVersion(latest, current) > 0 }
  } catch (error: any) {
    const message = error && error.name === 'TimeoutError' ? t('连 GitHub 超时了') : String((error && error.message) || error)
    return { ...base, error: message }
  }
}
