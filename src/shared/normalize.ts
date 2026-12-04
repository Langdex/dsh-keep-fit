import { EXERCISE_IDS, EXERCISES, REST_DEFAULT } from './exercises'
import { safeDateKey } from './date'
import { nowIso } from './time'
import { normalizePreference } from './i18n'
import type { KeepFitData, Log, Plan, PlanItem, Template } from './types'

/**
 * 数据归一：**同一份实现，Host 与 Client 都用它**。
 *
 * 以前两边各写一套，字段名曾经错位（done / checkedIn、restSeconds / rest），
 * 导致“打卡成功但界面不刷新”。现在只有一个真源。
 */

export const DATA_VERSION = 1

export interface NormalizeOptions {
  /** 客户端归一：只做透传与兼容，不重新生成 id、不截断 */
  client?: boolean
}

export function num(value: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

export function text(value: unknown, max = 200): string {
  if (value === null || value === undefined) return ''
  return String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .slice(0, max)
}

/** 新 id：不依赖 node:crypto（Client 也要用这份归一）。 */
export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function emptyData(recoveredFrom = ''): KeepFitData {
  const data: KeepFitData = {
    version: DATA_VERSION,
    // '' = 跟随平台语言；这里不给默认中文，否则「跟随平台」永远轮不到。
    settings: { locale: '' },
    templates: [],
    plans: [],
    logs: [],
  }
  if (recoveredFrom) data.recoveredFrom = recoveredFrom
  return data
}

export function normalizeItem(raw: any): PlanItem {
  const exerciseId = EXERCISE_IDS.includes(raw?.exerciseId) ? String(raw.exerciseId) : 'pushup'
  const timed = EXERCISES.find((item) => item.id === exerciseId)?.timed === true
  return {
    // 保留前端 id（编辑计划时要靠它定位这一行），旧的 rest 字段也认。
    id: text(raw?.id, 80) || newId('it'),
    exerciseId,
    reps: timed ? 0 : num(raw?.reps, 0, 10000),
    duration: timed ? num(raw?.duration, 0, 36000) : 0,
    sets: num(raw?.sets, 1, 100, 1),
    restSeconds: num(raw?.restSeconds ?? raw?.rest, 0, 3600, REST_DEFAULT),
    feeling: text(raw?.feeling, 120),
  }
}

export function normalizeItems(list: unknown): PlanItem[] {
  if (!Array.isArray(list)) return []
  return list.slice(0, 50).map(normalizeItem)
}

export function normalizeTemplate(raw: any, options: NormalizeOptions = {}): Template {
  const now = nowIso()
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : newId('tpl'),
    // 名字留空，由界面按当前语言补「未命名模板」之类的占位；
    // 存成中文就会在英文界面里露出来。
    name: text(raw?.name, 60) || '',
    items: normalizeItems(raw?.items),
    note: text(raw?.note, 300),
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: now,
  }
}

export function normalizePlan(raw: any, options: NormalizeOptions = {}): Plan {
  const now = nowIso()
  // Host 认 done；Client 侧旧数据可能只有 checkedIn。
  const done = raw?.done === true || (options.client === true && raw?.checkedIn === true)
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : newId('plan'),
    date: safeDateKey(raw?.date),
    name: text(raw?.name, 60) || '',
    items: normalizeItems(raw?.items),
    note: text(raw?.note, 300),
    templateId: typeof raw?.templateId === 'string' ? raw.templateId : '',
    done,
    doneAt: done ? (typeof raw?.doneAt === 'string' ? raw.doneAt : now) : '',
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: now,
  }
}

export function normalizeLog(raw: any): Log {
  const now = nowIso()
  return {
    id: typeof raw?.id === 'string' && raw.id ? raw.id : newId('log'),
    date: safeDateKey(raw?.date),
    planId: text(raw?.planId, 80),
    planName: text(raw?.planName, 60) || '',
    items: normalizeItems(raw?.items),
    note: text(raw?.note, 300),
    checkinAt: typeof raw?.checkinAt === 'string' ? raw.checkinAt : now,
  }
}

export function normalizeData(raw: any, options: NormalizeOptions = {}): KeepFitData {
  const data = emptyData()
  if (!raw || typeof raw !== 'object') return data
  data.settings = { locale: normalizePreference(raw.settings && raw.settings.locale) }
  if (Array.isArray(raw.templates)) data.templates = raw.templates.slice(0, 200).map((item: any) => normalizeTemplate(item, options))
  if (Array.isArray(raw.plans)) data.plans = raw.plans.slice(-3000).map((item: any) => normalizePlan(item, options))
  if (Array.isArray(raw.logs)) data.logs = raw.logs.slice(-20000).map(normalizeLog)
  if (Array.isArray(raw.exercises)) data.exercises = normalizeExercises(raw.exercises)
  if (typeof raw.recoveredFrom === 'string' && raw.recoveredFrom !== '') data.recoveredFrom = raw.recoveredFrom
  return data
}

/** 训练项目：兼容旧数据用 name 而不是 label 的形状。 */
export function normalizeExercises(list: any[]): KeepFitData['exercises'] {
  return list
    .filter((item) => item && typeof item.id === 'string')
    .map((item) => ({
      id: item.id,
      name: typeof item.label === 'string' ? item.label : String(item.name ?? item.id),
      label: typeof item.label === 'string' ? item.label : String(item.name ?? item.id),
      unit: item.unit === 'seconds' || item.timed === true ? 'seconds' : 'reps',
      timed: item.timed === true || item.unit === 'seconds',
    }))
}

/**
 * 客户端把 /state 的返回整成 store 里的形状：
 * Host 已经把数据归一好了，这里主要是补 exercises、对账字段名。
 */
export function normalizeClientState(payload: any): KeepFitData {
  const body = payload || {}
  const data = normalizeData(
    {
      ...emptyData(),
      ...body,
      exercises: body.exercises || body.data?.exercises,
    },
    { client: true },
  )
  if (!data.exercises) data.exercises = normalizeExercises(EXERCISES)
  return data
}
