/**
 * 统计计算：按日 / 按周 / 按月，口径与 Host 导出保持一致。
 * 当量换算：计时项目 10 秒 = 1 个当量；其余按个数。
 */
import type { KeepFitData, Log, StatsScope, StatsResult, ExerciseStatRow, PlanItem } from '@shared/types'
import { dateKey, shiftKey, weekStart, startOfMonth } from '@shared/date'
import { EXERCISES, isTimed } from '@shared/exercises'
import { repsOf } from './logic'
import { tText } from './i18n'

export interface ExerciseLike {
  id: string
  label?: string
  name?: string
}

export interface ExerciseEntry {
  times: number
  sets: number
  reps: number
}

function lastDayOfMonth(anchor: string): string {
  const [year, month] = anchor.split('-').map((part) => Number(part))
  const last = new Date(Date.UTC(year, month, 0))
  return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, '0')}-${String(last.getUTCDate()).padStart(2, '0')}`
}

function dayList(from: string, to: string): string[] {
  const days: string[] = []
  for (let guard = 0, cursor = from; guard < 400 && cursor <= to; guard += 1) {
    days.push(cursor)
    cursor = shiftKey(cursor, 1)
  }
  return days
}

function addLog(byDay: Map<string, Map<string, ExerciseEntry>>, byExercise: Map<string, ExerciseEntry>, log: Log): void {
  const day = byDay.get(String(log.date || ''))
  for (const item of log.items || []) {
    const sets = Number(item.sets) || 0
    const reps = repsOf(item as PlanItem) * sets
    for (const target of [byExercise, day].filter(Boolean) as Map<string, ExerciseEntry>[]) {
      const entry = target.get(item.exerciseId) || { times: 0, sets: 0, reps: 0 }
      entry.times += 1
      entry.sets += sets
      entry.reps += reps
      target.set(item.exerciseId, entry)
    }
  }
}

/**
 * @param scope 'day' | 'week' | 'month'
 * @param anchor 视角日期（YYYY-MM-DD）。日=当天；周=所在自然周（周一至周日）；月=所在自然月。
 * @param scopeByExercise 为 true 时额外给出按训练项目的排行（byExercise）。
 */
export function buildStats(data: KeepFitData, scope: StatsScope = 'week', anchor: string = dateKey(), scopeByExercise = false): StatsResult {
  const safeAnchor = anchor || dateKey()
  let from = safeAnchor
  let to = safeAnchor
  if (scope === 'week') {
    from = weekStart(safeAnchor)
    to = shiftKey(from, 6)
  } else if (scope === 'month') {
    from = startOfMonth(safeAnchor)
    to = lastDayOfMonth(safeAnchor)
  }

  const days = dayList(from, to)
  const byDay = new Map<string, Map<string, ExerciseEntry>>()
  for (const day of days) byDay.set(day, new Map())
  const byExercise = new Map<string, ExerciseEntry>()
  const matched: Log[] = []

  for (const log of data.logs || []) {
    if (!byDay.has(String(log.date || ''))) continue
    matched.push(log)
    addLog(byDay, byExercise, log)
  }

  const labels = new Map<string, string>()
  for (const exercise of [...EXERCISES, ...normalizeExerciseList(data.exercises)]) {
    // 项目名在数据/内置表里是中文，行标签在展示层翻成当前语言。
    labels.set(exercise.id, tText(exercise.label || exercise.name || exercise.id))
  }

  let totalReps = 0
  let totalSets = 0
  const series = days.map((day) => {
    const bucket = byDay.get(day) || new Map<string, ExerciseEntry>()
    let reps = 0
    let sets = 0
    for (const entry of bucket.values()) {
      reps += entry.reps
      sets += entry.sets
    }
    totalReps += reps
    totalSets += sets
    return { date: day, equivalent: reps, sets }
  })

  const exerciseRows: ExerciseStatRow[] = []
  for (const exercise of [...EXERCISES, ...normalizeExerciseList(data.exercises)]) {
    const entry = byExercise.get(exercise.id)
    if (!entry) continue
    exerciseRows.push({
      exerciseId: exercise.id,
      label: labels.get(exercise.id) || exercise.id,
      equivalent: entry.reps,
      sets: entry.sets,
      times: entry.times,
      unit: isTimed(exercise.id) ? 'seconds' : 'reps',
    })
  }

  const result: StatsResult = {
    scope,
    anchor: safeAnchor,
    from,
    to,
    dayCount: days.length,
    equivalent: totalReps,
    sets: totalSets,
    series,
    exerciseRows,
    logs: matched,
  }
  if (scopeByExercise) result.byExercise = exerciseRows
  return result
}

function normalizeExerciseList(list: ExerciseLike[] | undefined): ExerciseLike[] {
  if (!Array.isArray(list)) return []
  const seen = new Set(EXERCISES.map((exercise) => exercise.id))
  const out: ExerciseLike[] = []
  for (const exercise of list) {
    if (!exercise || typeof exercise.id !== 'string' || seen.has(exercise.id)) continue
    seen.add(exercise.id)
    out.push(exercise)
  }
  return out
}

export function sortExerciseRows(rows: ExerciseStatRow[]): ExerciseStatRow[] {
  return [...rows].sort((left, right) => right.equivalent - left.equivalent || right.sets - left.sets)
}
