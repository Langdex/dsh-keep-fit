import type { KeepFitData, ExerciseStatRow, Log, StatsResult } from '../shared/types'

/**
 * 统计计算：**纯函数**，只吃数据、吐结果，不碰文件也不碰 HTTP。
 *
 * 口径说明：
 * - 计时项目（平板支撑）按 **10 秒 = 1 个当量**折算，和打卡页“当量”列一致；
 * - 只统计**已打卡**的计划（未打卡的不算练过）；
 * - scope 支持 day / week / month / exercise，anchor 是日期（YYYY-MM-DD），不传就取今天。
 */

const TIMED_UNIT_SECONDS = 10

export function localDateKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function shiftKey(key: string, deltaDays: number): string {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + deltaDays)
  return date.toISOString().slice(0, 10)
}

function weekStart(key: string): string {
  const date = new Date(`${key}T00:00:00Z`)
  const day = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - day)
  return date.toISOString().slice(0, 10)
}

function monthStart(key: string): string {
  return `${key.slice(0, 7)}-01`
}

/**
 * 某条记录里某个项目的当量；没有这个项目返回 0。
 *
 * 口径必须和客户端一致（logic.ts 的 planReps）：**单组当量 × 组数**。
 * 这里曾经漏了乘组数，导致统计页/导出 md 的“训练当量”只有真实值的三分之一左右。
 */
function itemEquivalent(item: { exerciseId: string; reps?: number; duration?: number; sets?: number }, exerciseId: string | 'all', unitOf: (id: string) => 'reps' | 'seconds'): number {
  if (exerciseId !== 'all' && item.exerciseId !== exerciseId) return 0
  const sets = Number(item.sets) || 1
  const perSet = unitOf(item.exerciseId) === 'seconds' ? Math.max(0, Number(item.duration) || 0) / TIMED_UNIT_SECONDS : Math.max(0, Number(item.reps) || 0)
  return perSet * sets
}

export interface BuildStatsOptions {
  /** 项目 -> 单位（计时/次数）。默认按数据里的 exercises 字段判断。 */
  unitOf?: (id: string) => 'reps' | 'seconds'
}

export function buildStats(data: KeepFitData, scope: string, anchor: string, options: BuildStatsOptions = {}): StatsResult {
  const unitOf = options.unitOf ?? ((id: string) => {
    const found = (data.exercises || []).find((item) => item.id === id)
    return found?.unit === 'seconds' || found?.timed ? 'seconds' : 'reps'
  })
  const by = scope === 'exercise' ? 'all' : scope
  const anchorKey = anchor || localDateKey(Date.now())
  let from = anchorKey
  let to = anchorKey
  if (scope === 'week') {
    from = weekStart(anchorKey)
    to = shiftKey(from, 6)
  } else if (scope === 'month') {
    from = monthStart(anchorKey)
    const date = new Date(`${from}T00:00:00Z`)
    date.setUTCMonth(date.getUTCMonth() + 1)
    date.setUTCDate(0)
    to = date.toISOString().slice(0, 10)
  } else if (scope === 'exercise') {
    from = ''
    to = anchorKey
  }

  const logs = (data.logs || []).filter((log: Log) => {
    if (scope === 'exercise') return log.date <= to
    return log.date >= from && log.date <= to
  })
  const byDate = new Map<string, { date: string; equivalent: number; sets: number }>()
  const byExercise = new Map<string, { exerciseId: string; label: string; equivalent: number; sets: number }>()
  let reps = 0
  let sets = 0
  for (const log of logs) {
    const day = byDate.get(log.date) ?? { date: log.date, equivalent: 0, sets: 0 }
    for (const item of log.items || []) {
      const equivalent = itemEquivalent(item, by, unitOf)
      const itemSets = Math.max(0, Number(item.sets) || 0)
      reps += equivalent
      sets += itemSets
      day.equivalent += equivalent
      day.sets += itemSets
      const row = byExercise.get(item.exerciseId) ?? { exerciseId: item.exerciseId, label: item.exerciseId, equivalent: 0, sets: 0 }
      row.equivalent += equivalent
      row.sets += itemSets
      byExercise.set(item.exerciseId, row)
    }
    byDate.set(log.date, day)
  }

  const unitMap = new Map<string, ExerciseStatRow['unit']>()
  for (const ex of data.exercises || []) unitMap.set(ex.id, ex.unit)

  const series = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).map((row) => ({
    date: row.date.slice(5),
    equivalent: Math.round(row.equivalent * 10) / 10,
    sets: row.sets,
  }))
  const dayCount = byDate.size

  return {
    scope: scope as StatsResult['scope'],
    anchor: anchorKey,
    from,
    to,
    dayCount,
    equivalent: Math.round(reps * 10) / 10,
    sets,
    series,
    exerciseRows: [...byExercise.values()]
      .map((row) => ({
        exerciseId: row.exerciseId,
        label: row.label,
        equivalent: Math.round(row.equivalent * 10) / 10,
        sets: row.sets,
        unit: (unitMap.get(row.exerciseId) ?? 'reps') as ExerciseStatRow['unit'],
        times: 0,
      }))
      .sort((a, b) => b.equivalent - a.equivalent),
    logs,
  }
}
