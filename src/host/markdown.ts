import { formatDateTime } from '../shared/time'
import { localDateKey } from './stats'

/**
 * 导出给前端用的统计数据形状（含脚本里用到的中文列名）。
 * 中文键名是有意保留的：Client 的柱图/表格直接用 series[i].当量 / series[i].组数。
 */
export interface ExportStats {
  scope: string
  anchor: string
  from: string
  to: string
  dayCount: number
  equivalent: number
  sets: number
  series: Array<Record<string, string | number>>
  exerciseRows: Array<{ exerciseId: string; times: number; sets: number; equivalent: number }>
  logs: Array<Record<string, unknown> & { date: string; planName?: string; items?: any[] }>
  byExercise?: boolean
}

export interface ExerciseLike {
  id: string
  name: string
  unit: 'reps' | 'seconds'
  timed: boolean
}

/** 计划里某一条的“每套次数”：计时项目按 10 秒 = 1 个当量折算。 */
function perSet(item: any, exercises: ExerciseLike[], num: (value: unknown, min: number, max: number) => number): number {
  const ex = exercises.find((entry) => entry.id === item.exerciseId)
  return ex && ex.timed ? num(item.duration, 0, 36000) / 10 : num(item.reps, 0, 10000)
}

export interface MarkdownOptions {
  exercises: ExerciseLike[]
  restDefault: number
  num: (value: unknown, min: number, max: number) => number
  /** 这一周的周一（UTC，YYYY-MM-DD） */
  weekStart: (key: string) => string
  /** 日期平移（UTC，YYYY-MM-DD） */
  shiftKey: (key: string, deltaDays: number) => string
}

function mdCell(value: unknown): string {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

export function itemLabel(item: any, opts: MarkdownOptions): string {
  const ex = opts.exercises.find((entry) => entry.id === item.exerciseId)
  const sets = opts.num(item.sets, 1, 100)
  if (ex && ex.timed) return `${ex.name} ${opts.num(item.duration, 0, 36000)} 秒 × ${sets} 组`
  return `${ex ? ex.name : item.exerciseId} ${opts.num(item.reps, 0, 10000)} 个 × ${sets} 组`
}

/** 一条记录折算的训练当量（个数；计时项目按 10 秒 ≈ 1 个）。 */
export function logEquivalent(items: any[], exercises: ExerciseLike[], num: (value: unknown, min: number, max: number) => number): number {
  let total = 0
  for (const item of items || []) total += perSet(item, exercises, num) * num(item.sets, 0, 100)
  return total
}

/** 给前端导出的结构化统计（口径与 Client 的统计页一致：只算已打卡的记录）。 */
export function buildExportStats(data: any, scope: string, anchor: string, opts: MarkdownOptions): ExportStats {
  const plans = data.plans || []
  const logs = data.logs || []
  const plansById = new Map(plans.map((plan: any) => [plan.id, plan]))
  const from = scope === 'week' ? opts.weekStart(anchor) : scope === 'month' ? `${anchor.slice(0, 7)}-01` : anchor
  const to = scope === 'week' ? opts.shiftKey(from, 6) : scope === 'month' ? opts.shiftKey(`${opts.shiftKey(from, 32).slice(0, 7)}-01`, -1) : anchor
  const reached = logs.filter((log: any) => log.date >= from && log.date <= to)
  const byDate = new Map<string, { date: string; reps: number; sets: number }>()
  const byExercise = new Map<string, { exerciseId: string; times: number; sets: number; equivalent: number }>()
  let totalReps = 0
  let totalSets = 0
  for (const log of reached) {
    // 统计以打卡那一刻的记录为准：计划后来被删除也不影响历史统计。
    const plan = plansById.get(log.planId) as any
    const items = Array.isArray(log.items) && log.items.length ? log.items : plan ? plan.items || [] : []
    const bucket = byDate.get(log.date) ?? { date: log.date, reps: 0, sets: 0 }
    for (const item of items) {
      const sets = opts.num(item.sets, 0, 100)
      // 当量 = 单组当量 × 组数（和客户端 planReps 同一口径）；少乘组数会让合计只有零头
      const reps = perSet(item, opts.exercises, opts.num) * (sets || 1)
      bucket.reps += reps
      bucket.sets += sets
      totalReps += reps
      totalSets += sets
      const row = byExercise.get(item.exerciseId) ?? { exerciseId: item.exerciseId, times: 0, sets: 0, equivalent: 0 }
      row.times += 1
      row.sets += sets
      row.equivalent += reps
      byExercise.set(item.exerciseId, row)
    }
    byDate.set(log.date, bucket)
  }
  const series: Array<Record<string, string | number>> = []
  for (let cursor = from; cursor <= to; cursor = opts.shiftKey(cursor, 1)) {
    const bucket = byDate.get(cursor)
    series.push({ date: cursor, equivalent: Math.round(bucket ? bucket.reps : 0), sets: bucket ? bucket.sets : 0 })
  }
  return {
    scope,
    anchor,
    from,
    to,
    dayCount: reached.length,
    equivalent: Math.round(totalReps),
    sets: totalSets,
    series: scope === 'day' ? series.slice(-7) : series,
    exerciseRows: [...byExercise.values()].sort((a, b) => b.equivalent - a.equivalent),
    logs: reached.map((log: any) => {
      const plan = plansById.get(log.planId) as any
      return { ...log, planName: plan ? plan.name : log.planName }
    }),
  }
}

/**
 * Markdown 报告：按日/按周/按月（含每日明细）或按训练项目两种口径。
 * format=md 直接返回文本，便于 curl / 浏览器打开看报告。
 */
export function renderMarkdown(result: ExportStats, opts: MarkdownOptions): string {
  const label = result.scope === 'day' ? '按日' : result.scope === 'week' ? '按周' : '按月'
  const byExercise = result.byExercise === true
  const lines: string[] = []
  lines.push(`# 健身打卡统计（${byExercise ? '按训练项目' : label}）`, '')
  lines.push(`> 生成时间：${formatDateTime(Date.now())}（UTC+8）`, '')
  lines.push(`- 区间：${result.from} ~ ${result.to}`)
  lines.push(`- 打卡天数：${result.dayCount}`)
  lines.push(`- 训练当量合计：${result.equivalent}`)
  lines.push(`- 总组数：${result.sets}`, '')
  const exerciseTable = () => {
    if (!result.exerciseRows.length) {
      lines.push('_这个区间还没有打卡记录。_')
      return
    }
    lines.push('| 训练项目 | 次数 | 组数 | 训练当量 |', '| --- | --- | --- | --- |')
    for (const row of result.exerciseRows) {
      const ex = opts.exercises.find((entry) => entry.id === row.exerciseId)
      lines.push(`| ${mdCell(ex ? ex.name : row.exerciseId)} | ${row.times} | ${row.sets} | ${Math.round(row.equivalent)} |`)
    }
  }
  if (byExercise) {
    lines.push('## 按训练项目', '')
    exerciseTable()
    lines.push('')
  }
  lines.push('## 按日明细', '')
  lines.push('| 日期 | 训练当量 | 组数 | 感受 |', '| --- | --- | --- | --- |')
  for (const item of result.series) {
    const log = result.logs.find((entry) => entry.date === String(item.date))
    const feelings = log && Array.isArray(log.items) ? [...new Set(log.items.map((it: any) => it.feeling).filter(Boolean))].join('、') : ''
    lines.push(`| ${item.date} | ${item.equivalent} | ${item.sets} | ${mdCell(feelings) || '-'} |`)
  }
  if (!byExercise) {
    lines.push('', '## 按训练项目', '')
    exerciseTable()
  }
  lines.push('', '## 打卡记录', '')
  if (!result.logs.length) lines.push('_这个区间还没有打卡记录。_')
  else {
    for (const log of result.logs) {
      lines.push(`### ${log.date} · ${mdCell(log.planName)}`, '')
      const items = Array.isArray(log.items) ? log.items : []
      for (const item of items) {
        const rest = opts.num(item.restSeconds, 0, 3600) || opts.restDefault
        lines.push(`- ${itemLabel(item, opts)} · 休息 ${rest} 秒${item.feeling ? ' · ' + mdCell(item.feeling) : ''}`)
      }
      lines.push('')
    }
  }
  lines.push('', '---', '', '由 dsh-keep-fit 插件生成。')
  return lines.join('\n')
}

export { localDateKey }
