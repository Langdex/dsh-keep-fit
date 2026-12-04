/**
 * dsh-keep-fit 的共享类型：Host 与 Client 用同一份定义，字段名再也不会两边写错。
 *
 * 命名约定：能中文就别中文——序列化进 JSON 的字段一律英文；
 * 只有“给人看的报告表头”才用中文。
 */

import type { LocalePreference } from './i18n'

export type ExerciseId = 'pushup' | 'squat' | 'plank' | 'dumbbell' | 'situp'
export type ExerciseUnit = 'reps' | 'seconds'

export interface Exercise {
  id: string
  name: string
  label: string
  unit: ExerciseUnit
  timed: boolean
}

export interface PlanItem {
  id: string
  exerciseId: string
  /** 每套个数（计时项目恒为 0） */
  reps: number
  /** 每套持续秒数（只对计时项目有意义） */
  duration: number
  sets: number
  restSeconds: number
  /** 兼容旧数据：老版本把休息秒数写在这个字段里 */
  rest?: number
  feeling: string
}

export interface Template {
  id: string
  name: string
  items: PlanItem[]
  note: string
  createdAt: string
  updatedAt: string
}

export interface Plan {
  id: string
  date: string
  name: string
  items: PlanItem[]
  note: string
  templateId: string
  done: boolean
  doneAt: string
  /** 兼容旧数据：老版本用 checkedIn 表示已打卡 */
  checkedIn?: boolean
  createdAt: string
  updatedAt: string
}

export interface Log {
  id: string
  date: string
  planId: string
  planName: string
  items: PlanItem[]
  note: string
  checkinAt: string
}

export interface Settings {
  /** 界面语言：'zh-CN' | 'en' 是显式选择，'' 表示跟随平台语言 */
  locale: LocalePreference
}

export interface KeepFitData {
  version: number
  settings: Settings
  templates: Template[]
  plans: Plan[]
  logs: Log[]
  exercises?: Exercise[]
  /** 数据文件坏了被读成空时的备份路径（只在内存里出现，写完就丢） */
  recoveredFrom?: string
}

export type StatsScope = 'day' | 'week' | 'month'

export interface ExerciseStatRow {
  exerciseId: string
  label: string
  /** 训练当量（个数；计时项目按 10 秒 ≈ 1 个折算） */
  equivalent: number
  sets: number
  /** 出现次数（日志条数里含该项目的次数）；宿主侧历史汇总不统计，恒为 0 */
  times: number
  unit: ExerciseUnit
}

export interface StatsResult {
  scope: StatsScope
  anchor: string
  from: string
  to: string
  dayCount: number
  /** 训练当量合计 */
  equivalent: number
  sets: number
  series: Array<{ date: string; equivalent: number; sets: number }>
  exerciseRows: ExerciseStatRow[]
  /** 命中的训练记录（按范围筛过） */
  logs: Log[]
  /** 按训练项目聚合时的排行，undefined 表示没开这项 */
  byExercise?: ExerciseStatRow[]
}

export interface ActionResult {
  ok: boolean
  message?: string
}
