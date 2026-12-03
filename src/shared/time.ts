/**
 * 时间：整个插件只从这里取“现在”。
 *
 * 为什么不用 `new Date().toISOString()`：它给的是 UTC（+00:00），一台在
 * 东八区的机器上打卡，记录里会写成比本地时间早 8 小时的时刻，导出和排查时都要
 * 自己心算一遍。这里统一按 **UTC+8** 生成带偏移量的 ISO 串：
 *
 *   nowIso()            → '2026-12-03T10:36:20+08:00'
 *   nowIso(0)           → '2026-12-03T02:36:20+00:00'（要 UTC 就显式传 0）
 *   formatDateTime(...) → '2026-12-03 10:36'
 *
 * 带 +08:00 的串仍然是标准 ISO 8601：`new Date(s)`、字符串比较、JSON 都不受影响，
 * 而人眼看到的就是本地时间。历史数据里已有的 `...Z` 串不用迁移——
 * formatDateTime 会按偏移量换算后再显示。
 *
 * 注意这里刻意只做“时刻”的时区问题；`dateKey()`（YYYY-MM-DD）本来就是按本地
 * 日历取的，和这里保持同一口径。
 */

/** 插件记录时间用的时区偏移（分钟）。要改时区只改这一处。 */
export const APP_OFFSET_MINUTES = 8 * 60

const OFFSET_MINUTES = APP_OFFSET_MINUTES

const pad2 = (value: number): string => String(Math.floor(value)).padStart(2, '0')

/** 由偏移分钟数得到 '±HH:MM'。 */
export function offsetLabel(minutes: number = OFFSET_MINUTES): string {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(Math.round(minutes))
  return `${sign}${pad2(abs / 60)}:${pad2(abs % 60)}`
}

/** 把某时刻写成指定偏移量下的 `YYYY-MM-DDTHH:mm:ss±HH:MM`。 */
export function isoWithOffset(ms: number = Date.now(), minutes: number = OFFSET_MINUTES): string {
  const shifted = new Date(ms + minutes * 60000)
  const date = `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`
  const time = `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}:${pad2(shifted.getUTCSeconds())}`
  return `${date}T${time}${offsetLabel(minutes)}`
}

/** 现在（UTC+8，带偏移量）。所有 doneAt / createdAt / updatedAt / checkedAt 都该用它。 */
export function nowIso(minutes: number = OFFSET_MINUTES): string {
  return isoWithOffset(Date.now(), minutes)
}

/** 现在的日期键（YYYY-MM-DD，按 +08:00 的日历）。 */
export function nowDateKey(minutes: number = OFFSET_MINUTES): string {
  return isoWithOffset(Date.now(), minutes).slice(0, 10)
}

/** 解析成毫秒；空串 / 坏值返回 NaN，调用方自己决定怎么兜底。 */
export function toMs(value: string | number | Date | null | undefined): number {
  if (value === null || value === undefined || value === '') return NaN
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'number') return value
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : NaN
}

/** `YYYY-MM-DD HH:mm`；解析不了就原样返回，别在界面上显示 Invalid Date。 */
export function formatDateTime(value: string | number | Date | null | undefined, minutes: number = OFFSET_MINUTES): string {
  const ms = toMs(value)
  if (!Number.isFinite(ms)) return typeof value === 'string' ? value : ''
  return isoWithOffset(ms, minutes).replace('T', ' ').slice(0, 16)
}

/** `HH:mm`；只取时分用（列表右上角那种“几点打的卡”）。 */
export function formatTime(value: string | number | Date | null | undefined, minutes: number = OFFSET_MINUTES): string {
  const ms = toMs(value)
  if (!Number.isFinite(ms)) return ''
  return isoWithOffset(ms, minutes).slice(11, 16)
}

/** `YYYY-MM-DD`（按时区换算后的日历日）。 */
export function formatDate(value: string | number | Date | null | undefined, minutes: number = OFFSET_MINUTES): string {
  const ms = toMs(value)
  if (!Number.isFinite(ms)) return typeof value === 'string' ? value.slice(0, 10) : ''
  return isoWithOffset(ms, minutes).slice(0, 10)
}
