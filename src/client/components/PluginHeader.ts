/**
 * 面板顶部那一行：图标、名称、版本号、完整包名、检查更新、仓库入口。
 * 点包名弹出「关于」。
 *
 * 这里刻意不做「插件详情页」，只做一个和面板同宽的信息条：
 * 版本与包名由 Host 的 plugin.info 路由给（读的是 scripts/package.json），
 * 前端不重复写死任何版本号，发版只需要改 package.json。
 */
import React from 'react'
import { useAutoNotice, useStateSafe, useEffectSafe } from '../hooks'
import { t, tText } from '../i18n'


export interface PluginMeta {
  name: string
  version: string
  description: string
  license: string
  repository: string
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

/** 图标统一走内联 SVG：不引外链、不依赖宿主图标表，深浅色都跟 currentColor 走。 */
const ICON_GITHUB =
  'M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.87-.01-1.7-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.63.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 2.5-.34c.85 0 1.71.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2z'

const ICON_REFRESH =
  'M12 5V2L8 6l4 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z'

function SvgIcon(props: { path: string; size?: number; spin?: boolean }) {
  const size = props.size || 16
  return React.createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'currentColor',
      'aria-hidden': 'true',
      focusable: 'false',
      className: props.spin ? 'kf-spin' : undefined,
    },
    React.createElement('path', { d: props.path }),
  )
}

export interface PluginHeaderProps {
  icon?: React.ReactNode
  title: string
  subtitle?: string
  fetchJson?: <T = any>(path: string, body?: unknown) => Promise<T>
  /** 切换按钮上显示的文字（点一下切到那个语言） */
  localeLabel?: string
  onToggleLocale?: () => void
}

export function PluginHeader(props: PluginHeaderProps) {
  const [meta, setMeta] = useStateSafe<PluginMeta | null>(null)
  const [about, setAbout] = useStateSafe<boolean>(false)
  const [checking, setChecking] = useStateSafe<boolean>(false)
  // 提示条统一 5 秒自动消失；重新检查会重置计时（useAutoNotice 内部先清旧的）。
  const [result, setResult] = useAutoNotice<UpdateResult>()
  const [failed, setFailed] = useAutoNotice<string>()

  useEffectSafe(() => {
    let alive = true
    const load = async () => {
      if (!props.fetchJson) return
      try {
        const payload = await props.fetchJson<{ meta: PluginMeta }>('plugin.info')
        if (alive && payload && payload.meta) setMeta(payload.meta)
      } catch {
        // 版本信息拿不到不影响用插件本体，静默降级（不显示版本号）。
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [props.fetchJson])

  const check = async () => {
    if (!props.fetchJson || checking) return
    setChecking(true)
    setFailed(null)
    try {
      const payload = await props.fetchJson<UpdateResult>('update.check')
      setResult(payload)
    } catch (error: any) {
      setFailed(String((error && error.message) || error))
    } finally {
      setChecking(false)
    }
  }

  const repo = meta && meta.repository ? meta.repository : ''
  const repoUrl = repo ? `https://github.com/${repo}` : 'https://github.com/Langdex/dsh-keep-fit'
  const pkg = meta && meta.name ? meta.name : ''

  return React.createElement(
    'div',
    { className: 'kf-head' },
    React.createElement(
      'div',
      { className: 'kf-headline' },
      props.icon ? React.createElement('span', { className: 'kf-logo' }, props.icon) : null,
      React.createElement('h2', { className: 'kf-title' }, props.title),
      meta ? React.createElement('span', { className: 'kf-badge' }, `v${meta.version}`) : null,
      pkg
        ? React.createElement(
            'button',
            {
              type: 'button',
              className: 'kf-pkg',
              title: t('查看插件详情'),
              onClick: () => setAbout(true),
            },
            pkg,
          )
        : null,
      React.createElement(
        'div',
        { className: 'kf-headline-actions' },
        // 语言切换放在最左，跟右侧「刷新 / 仓库」两个图标分开放，避免误点。
        props.onToggleLocale
          ? React.createElement(
              'button',
              {
                type: 'button',
                className: 'kf-iconbtn kf-langbtn',
                title: t('切换界面语言'),
                'aria-label': t('切换界面语言'),
                onClick: () => {
                  if (props.onToggleLocale) props.onToggleLocale()
                },
              },
              props.localeLabel || 'EN',
            )
          : null,
        React.createElement(
          'button',
          { type: 'button', className: 'kf-iconbtn', title: t('检查更新'), 'aria-label': t('检查更新'), disabled: checking, onClick: () => void check() },
          React.createElement(SvgIcon, { path: ICON_REFRESH, spin: checking }),
        ),
        React.createElement(
          'a',
          { className: 'kf-iconbtn', title: t('打开 GitHub 仓库'), 'aria-label': t('打开 GitHub 仓库'), href: repoUrl, target: '_blank', rel: 'noreferrer noopener' },
          React.createElement(SvgIcon, { path: ICON_GITHUB }),
        ),
      ),
    ),
    props.subtitle ? React.createElement('span', { className: 'kf-sub' }, props.subtitle) : null,
    result
      ? React.createElement(
          'div',
          { className: 'kf-update', 'data-tone': result.error ? 'warn' : result.hasUpdate ? 'new' : 'ok' },
          result.error
            ? t('检查更新失败：{msg}', { msg: result.error })
            : !result.latest
              ? t('仓库还没有发布版本（没有 tag）')
              : result.hasUpdate
                ? t('发现新版本 v{latest}（当前 v{current}）· 去 Releases 下载', { latest: result.latest, current: result.current })
                : t('已是最新版本 v{current}', { current: result.current }),
          result.hasUpdate && result.url
            ? React.createElement('a', { className: 'kf-link', href: result.url, target: '_blank', rel: 'noreferrer noopener' }, t('打开 Releases'))
            : null,
          React.createElement(
            'button',
            {
              type: 'button',
              className: 'kf-link',
              onClick: () => setResult(null),
            },
            t('关闭'),
          ),
        )
      : null,
    failed ? React.createElement('div', { className: 'kf-update', 'data-tone': 'warn' }, t('检查更新失败：{msg}', { msg: failed })) : null,
    about && meta ? React.createElement(AboutDialog, { meta, icon: props.icon, title: props.title, onClose: () => setAbout(false) }) : null,
  )
}

export interface AboutDialogProps {
  meta: PluginMeta
  title: string
  icon?: React.ReactNode
  onClose: () => void
}

export function AboutDialog(props: AboutDialogProps) {
  const { meta } = props

  // Esc 关闭：弹窗盖住了整个面板，能一键退出才顺手（键盘用户不必去够那个 ×）。
  // 监听挂在 window 上而不是弹窗上，因为焦点可能在弹窗内任意一个可点元素上。
  useEffectSafe(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault()
        props.onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [props.onClose])

  const rows: Array<[string, React.ReactNode]> = [
    [t('包名'), React.createElement('code', { className: 'kf-mono' }, meta.name)],
    [
      t('GitHub 仓库'),
      React.createElement(
        'a',
        { className: 'kf-link', href: `https://github.com/${meta.repository}`, target: '_blank', rel: 'noreferrer noopener' },
        meta.repository,
      ),
    ],
    [t('版本'), `v${meta.version}`],
    [t('许可'), meta.license],
  ]

  // 点遮罩关闭；点卡片本身不关（stopPropagation）。
  return React.createElement(
    'div',
    { className: 'kf-mask', onClick: () => props.onClose(), role: 'presentation' },
    React.createElement(
      'div',
      { className: 'kf-about', role: 'dialog', 'aria-label': t('关于'), onClick: (event: any) => event.stopPropagation() },
      React.createElement(
        'div',
        { className: 'kf-about-head' },
        React.createElement('span', {}, t('关于')),
        React.createElement('button', { type: 'button', className: 'kf-about-close', 'aria-label': t('关闭'), onClick: () => props.onClose() }, '×'),
      ),
      React.createElement(
        'div',
        { className: 'kf-about-body' },
        props.icon ? React.createElement('span', { className: 'kf-about-logo' }, props.icon) : null,
        React.createElement('div', { className: 'kf-about-name' }, props.title),
        React.createElement('span', { className: 'kf-badge' }, `v${meta.version}`),
        // 描述来自 package.json（数据，不是界面写死的文案），过一遍 tText：词条里有就翻，没有就照原样显示
        meta.description ? React.createElement('p', { className: 'kf-about-desc' }, tText(meta.description)) : null,
        React.createElement(
          'dl',
          { className: 'kf-about-list' },
          rows.map((row) =>
            React.createElement(
              'div',
              { className: 'kf-about-row', key: row[0] },
              React.createElement('dt', {}, row[0]),
              React.createElement('dd', {}, row[1]),
            ),
          ),
        ),
      ),
    ),
  )
}
