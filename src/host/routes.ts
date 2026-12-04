import { promises as fsp } from 'node:fs'
import { join } from 'node:path'
import { EXERCISES } from '../shared/exercises'
import {
  num,
  normalizeData,
  normalizeItems,
  normalizeLog,
  normalizePlan,
  normalizeTemplate,
  text,
} from '../shared/normalize'
import { dateKey, shiftKey, weekStart } from '../shared/date'
import { DEFAULT_LOCALE, isLocale, normalizePreference, scopeLabel, tr } from '../shared/i18n'
import type { Locale } from '../shared/i18n'
import { nowDateKey, nowIso } from '../shared/time'
import { buildExportStats, renderMarkdown } from './markdown'
import { launchReveal } from './reveal'
import { checkUpdate } from './update'
import type { PluginMeta } from './update'
import type { KeepFitData, Log, Plan, Template } from '../shared/types'
import type { Capabilities } from './storage'
import { windowsPath } from './storage'

/**
 * 业务路由表：每个键就是 /dsh-keep-fit-api/<键>。
 *
 * 这里只放“业务规则”，不碰 HTTP，也不碰文件路径细节：
 * - 计划 / 模板 / 记录的增删改查；
 * - 打卡与取消打卡（打卡会顺带落一条训练记录）；
 * - 清空历史、打开数据目录、导出统计；
 * - 每条会写盘的路由**必须 return data**，withData 只在回调返回非 undefined 时才落盘。
 */

export interface RouteDeps {
  store: Capabilities
  dataDir: string
  dataFile: string
  revealScript: string
  /** 插件自己的 package.json 内容（包名/版本/仓库/许可），界面顶部与「关于」用 */
  meta: PluginMeta
}

export type Handler = (body: Record<string, any>, query: Record<string, string>) => Promise<unknown>

const MAX_LOGS = 20000
const REPORTS_DIR = 'reports'

/** route 之间共用的最小数据操作集（模板/计划/记录各自的读写）。 */
function upsert<T extends { id: string; updatedAt?: string }>(list: T[], entity: T, limit: number, front = false): void {
  const index = list.findIndex((item) => item.id === entity.id)
  if (index >= 0) list[index] = entity
  else if (front) list.unshift(entity)
  else list.push(entity)
  if (list.length > limit) list.splice(0, list.length - limit)
}

export function createRoutes(deps: RouteDeps): Record<string, Handler> {
  const { store, dataDir, dataFile, revealScript, meta } = deps
  const withData = store.withData

  /**
   * 导出用的公共选项。报告语言跟着插件设置走：宿主不知道平台界面语言，
   * 所以「跟随平台」在宿主侧就是中文（客户端已经把那一次选择存成了 zh-CN/en）。
   */
  const markdownOptions = (locale: Locale) => ({
    exercises: EXERCISES,
    restDefault: 120,
    locale,
    num: (value: unknown, min: number, max: number) => num(value, min, max),
    weekStart: (key: string) => weekStart(key),
    shiftKey: (key: string, delta: number) => shiftKey(key, delta),
  })

  return {
    /** 一次拿全量：前端首屏用。 */
    async state() {
      const data = await withData()
      return { ok: true, data, exercises: EXERCISES, updatedAt: nowIso() }
    },

    async 'template.save'(body) {
      const raw = body.template && typeof body.template === 'object' ? body.template : body
      const template = normalizeTemplate(raw)
      await withData((data) => {
        upsert(data.templates as Template[], template, 200, true)
        return data
      })
      return { ok: true, template }
    },

    async 'template.delete'(body) {
      const id = text(body.id, 80) || text(body.templateId, 80)
      if (!id) return { ok: false, error: 'missing-id' }
      await withData((data) => {
        data.templates = data.templates.filter((item) => item.id !== id)
        return data
      })
      return { ok: true, id }
    },

    /**
     * 界面语言偏好：存在插件自己的数据文件里（`settings.locale`）。
     * '' = 跟随平台语言；前端保存后 mutate 会立刻 refresh，所以切换是即时生效的。
     */
    async 'settings.save'(body) {
      const locale = normalizePreference(body && body.locale)
      await withData((data) => {
        data.settings = { locale }
        return data
      })
      return { ok: true, settings: { locale } }
    },

    async 'plan.save'(body) {
      const raw = body.plan && typeof body.plan === 'object' ? body.plan : body
      const plan = normalizePlan(raw)
      await withData((data) => {
        upsert(data.plans as Plan[], plan, 3000)
        return data
      })
      return { ok: true, plan }
    },

    /**
     * 删除计划。打卡记录用 planId 索到计划上，计划没了记录就是孤儿，
     * 所以跟 plan.cancel 一样连记录一起删——否则历史里会留下点不开、也撤销不掉的幽灵条目，
     * 统计里的次数/当量还会把它算进去。
     */
    async 'plan.delete'(body) {
      const id = text(body.id, 80) || text(body.planId, 80)
      if (!id) return { ok: false, error: 'missing-id' }
      let removedLogs = 0
      await withData((data) => {
        data.plans = data.plans.filter((item) => item.id !== id)
        const before = data.logs.length
        data.logs = data.logs.filter((item) => item.planId !== id)
        removedLogs = before - data.logs.length
        return data
      })
      return { ok: true, id, removedLogs }
    },

    async 'plan.checkin'(body) {
      // 前端合同是 { id }；早期版本用 planId，这里两种都认。
      const planId = text(body.id, 80) || text(body.planId, 80)
      if (!planId) return { ok: false, error: 'missing-id' }
      const feasibility = await withData<KeepFitData>()
      // 报错文案按插件里存的语言走：英文界面不该弹出中文提示。
      const savedLocale = feasibility.settings && feasibility.settings.locale
      const locale: Locale = isLocale(savedLocale) ? (savedLocale as Locale) : DEFAULT_LOCALE
      const planMissing = tr(locale, '计划不存在')
      const found = feasibility.plans.find((item: Plan) => item.id === planId)
      if (!found) throw Object.assign(new Error(planMissing), { status: 404, code: 'plan-not-found' })
      let record: Log | undefined
      const plan = await withData<KeepFitData>((data) => {
        const target = data.plans.find((item) => item.id === planId)
        if (!target) throw Object.assign(new Error(planMissing), { status: 404, code: 'plan-not-found' })
        const now = nowIso()
        target.done = true
        target.doneAt = now
        target.updatedAt = now
        const log = normalizeLog({
          ...target,
          id: normalizeLog({ ...target, id: `log_${target.id}` }).id,
          planId: target.id,
          planName: target.name,
          checkinAt: now,
        })
        const index = data.logs.findIndex((item: Log) => item.planId === target.id && item.date === target.date)
        if (index >= 0) data.logs[index] = log
        else data.logs.push(log)
        if (data.logs.length > MAX_LOGS) data.logs = data.logs.slice(-MAX_LOGS)
        record = log
        return data
      })
      return { ok: true, log: record, plan, id: planId }
    },

    async 'plan.cancel'(body) {
      const planId = text(body.id, 80) || text(body.planId, 80)
      if (!planId) return { ok: false, error: 'missing-id' }
      await withData((data) => {
        const target = data.plans.find((plan) => plan.id === planId)
        if (target) {
          target.done = false
          target.doneAt = ''
          target.updatedAt = nowIso()
        }
        data.logs = data.logs.filter((log) => log.planId !== planId)
        return data
      })
      return { ok: true, id: planId }
    },

    /**
     * 清空历史：只删训练记录，**模板和计划不动**（模板是配置，计划是当天安排）。
     * 必须 return data —— 这里曾把统计对象当返回值写进文件，整份数据被覆盖过。
     */
    async 'history.clear'() {
      let removed = 0
      const data = await withData<KeepFitData>((current) => {
        removed = current.logs.length
        current.logs = []
        return current
      })
      return { ok: true, removed: { logs: removed }, ...data }
    },

    async 'data.reveal'(body, query) {
      const targetDir = windowsPath(dataDir)
      const selectFile = (query?.select ?? '1') !== '0'
      const file = windowsPath(dataFile)
      const exists = await fsp
        .access(file)
        .then(() => true)
        .catch(() => false)
      const reveal = await launchReveal(targetDir, selectFile && exists ? file : '', revealScript)
      return { ok: true, launched: reveal.launched, error: reveal.error, path: targetDir, file: exists ? file : '' }
    },

    /**
     * 统计导出：
     * - format=json（默认）回结构化数据，前端拿去直接下载；
     * - ?format=md 由路由层按 Markdown 文本返回；
     * - ?write=1 时额外把 Markdown 写到 $DSH_HOME/dsh-keep-fit/reports/ 并返回绝对路径。
     */
    async 'stats.export'(body, query) {
      const q = query || {}
      const scope = ['day', 'week', 'month'].includes(q.scope) ? q.scope : 'week'
      const byExercise = q.by === 'exercise' || q.by === 'item'
      const anchor = q.anchor && /^\d{4}-\d{2}-\d{2}$/.test(q.anchor) ? q.anchor : nowDateKey()
      const data = await withData()
      const normalized = normalizeData(data)
      const saved: any = normalized.settings && normalized.settings.locale
      const reportLocale: Locale = isLocale(saved) ? saved : DEFAULT_LOCALE
      const options = markdownOptions(reportLocale)
      const result = { ...buildExportStats(normalized, scope, anchor, options), byExercise }
      const markdown = renderMarkdown(result, options)
      const label = scopeLabel(reportLocale, scope, byExercise)
      const filename =
        tr(reportLocale, '健身打卡') +
        '-' +
        label +
        '-' +
        result.from +
        (result.from === result.to ? '' : '_' + result.to) +
        '.md'
      let written = ''
      if (q.write === '1' || body?.write === 1) {
        const dir = join(dataDir, REPORTS_DIR)
        await fsp.mkdir(dir, { recursive: true })
        written = windowsPath(join(dir, filename))
        await fsp.writeFile(written, markdown, 'utf8')
      }
      return { ok: true, filename, markdown, written, stats: result }
    },

    /** 供 e2e 用：把模板/计划/记录全归一一次，顺手回写（幂等）。 */
    async 'data.normalize'() {
      const data = await withData((current) => normalizeData(current))
      return { ok: true, logs: data.logs.length, plans: data.plans.length, templates: data.templates.length }
    },

    /**
     * 插件自我介绍：包名、版本、仓库、许可。
     * 界面顶部那行与「关于」弹窗都读它，避免前端再抄一份版本号。
     */
    async 'plugin.info'() {
      return { ok: true, meta }
    },

    /**
     * 检查更新：拿仓库的 tag 和当前版本比。
     * 没网/被限流/仓库还没打 tag 都正常返回，由前端决定怎么提示。
     */
    async 'update.check'() {
      const normalized = normalizeData(await withData())
      const saved: any = normalized.settings && normalized.settings.locale
      return checkUpdate(meta.repository, meta.version, isLocale(saved) ? saved : DEFAULT_LOCALE)
    },
  }
}

/** 列表归一（视图重建 drafts 时用）。 */
export { normalizeItems }
