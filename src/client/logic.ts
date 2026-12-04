/**
 * 计时/等价换算与展示用的小工具。所有视图都从这里取，避免再各写一份。
 */
import type { Plan, PlanItem } from '@shared/types'
import { EXERCISES, EXERCISE_MAP, REST_DEFAULT, isTimed } from '@shared/exercises'
import { pad, shiftDate, dateKey, shiftKey } from '@shared/date'
import { t, tText } from './i18n'

export { pad, shiftDate, dateKey, isTimed }

export { EXERCISES, EXERCISE_MAP, REST_DEFAULT, isTimed as isTimedExercise }

let seq = 0

/** 轻量唯一 id：前端只用来做列表 key / 新项目临时 id，落盘时后端会再归一。 */
export function uid(prefix = 'x'): string {
  seq += 1
  return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`
}

export function exLabel(id: string): string {
  const exercise = EXERCISE_MAP.get(id)
  // 项目名存在数据里是中文（俯卧撑…），英文界面在展示层翻，不动存储值。
  return exercise ? tText(exercise.label || exercise.name) : id
}

/** 计时项目（平板支撑）按 10 秒 ≈ 1 个当量折算，便于和按个数的项目一起统计。 */
export function repsOf(item: PlanItem): number {
  if (isTimed(item.exerciseId)) return Math.max(0, Math.round((Number(item.duration) || 0) / 10))
  return Math.max(0, Number(item.reps) || 0)
}

export function itemSummary(item: PlanItem): string {
  const sets = item.sets || 1
  if (isTimed(item.exerciseId)) return t('{duration} 秒 × {sets} 组', { duration: item.duration || 0, sets })
  return t('{reps} 个 × {sets} 组', { reps: item.reps || 0, sets })
}

export function itemFeeling(item: PlanItem, done: boolean): string {
  if (done) return `· ${tText(item.feeling || t('正常'))}`
  return ''
}

/**
 * 列表里一条项目的展示文案：「俯卧撑 12 个 × 3 组」。
 *
 * 今日计划 / 计划模板 / 训练历史三个列表都用它——只写感受或只写数字都对不上，
 * 分散在三处写又一定会慢慢跑偏（历史上就出现过模板只显示「正常」）。
 * 入参放宽成 { exerciseId, reps?, duration?, sets? }，因为历史记录里的条目
 * 可能缺字段（旧数据），缺了就按 0 展示，不抛错。
 */
export function itemTitle(item: { exerciseId: string; reps?: number; duration?: number; sets?: number }, done: boolean = false): string {
  return `${exLabel(item.exerciseId)} ${itemSummary(item as PlanItem)} ${itemFeeling(item as PlanItem, done)}`
}

export function planReps(plan: Plan): number {
  return (plan.items || []).reduce((sum, item) => sum + repsOf(item) * (Number(item.sets) || 1), 0)
}

export function planSets(plan: Plan): number {
  return (plan.items || []).reduce((sum, item) => sum + (Number(item.sets) || 0), 0)
}

export function planRest(plan: Plan): number {
  const first = (plan.items || [])[0]
  const seconds = first ? Number(first.restSeconds ?? first.rest) : NaN
  return Number.isFinite(seconds) && seconds > 0 ? seconds : REST_DEFAULT
}

/** 已打卡判定：后端写 done，早期版本写过 checkedIn，两者都认。 */
export function planDone(plan: Plan | null | undefined): boolean {
  return Boolean(plan && ((plan as any).checkedIn || plan.done))
}

export function blankItem(exerciseId = 'pushup'): PlanItem {
  return { id: '', exerciseId, reps: 12, duration: 60, sets: 3, restSeconds: REST_DEFAULT, rest: REST_DEFAULT, feeling: t('正常') }
}

/** 从今天往前数 N 天的日期键（旧的在前）。 */
export function csvDates(days = 30): string[] {
  const list: string[] = []
  for (let index = days - 1; index >= 0; index -= 1) list.push(shiftKey(dateKey(), -index))
  return list
}

/** 卡片的 key：同一天可能有多次训练，用 id 兜底。 */
export function planKey(plan: Plan): string {
  return `${plan.date}:${plan.id || ''}:${plan.name || ''}`
}
