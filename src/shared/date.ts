import { nowDateKey } from './time'

/** 日期工具：客户端用本地时区，服务端统计用 UTC 口径（与旧实现保持一致）。 */

export function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** 本地时区的 YYYY-MM-DD */
export function dateKey(ms: number = Date.now()): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 合法的 YYYY-MM-DD 原样返回，否则取今天（UTC+8 日历，别用 UTC 取，否则晚上 8 点后会记成前一天） */
export function safeDateKey(value: unknown): string {
  const s = String(value ?? '')
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : nowDateKey()
}

/** 按本地时区平移 n 天，返回本地日期串 */
export function shiftDate(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  date.setDate(date.getDate() + delta)
  return dateKey(date.getTime())
}

/** 按 UTC 平移 n 天（服务端统计用，跨时区稳定） */
export function shiftKey(key: string, delta: number): string {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10)
}

/** 本周周一（本地时区） */
export function startOfWeek(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  const offset = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - offset)
  return dateKey(date.getTime())
}

/** 本周周一（UTC，服务端用） */
export function weekStart(key: string): string {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

/** 本月一号 */
export function startOfMonth(key: string): string {
  return `${key.slice(0, 7)}-01`
}

/** 从 from 到 to 的连续日期（最多 400 天，防御坏数据） */
export function csvDates(from: string, to: string): string[] {
  const out: string[] = []
  let cursor = from
  while (cursor <= to && out.length < 400) {
    out.push(cursor)
    cursor = shiftDate(cursor, 1)
  }
  return out
}
