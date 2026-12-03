/**
 * 数据归一自检：直接对着 src/shared/normalize.ts 跑，不再依赖客户端打包产物。
 *
 * 历史背景：Host 与 Client 以前各有一份 normalize，字段名曾错位
 * （done vs checkedIn、restSeconds vs rest），导致打卡状态时有时无。
 * 现在两边共用 src/shared/normalize.ts，这个脚本守住它的行为。
 *
 * 用法：node tools/norm-check.mjs
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'tools', '.tmp')
fs.mkdirSync(outDir, { recursive: true })
const outFile = path.join(outDir, 'normalize.mjs')

await build({
  entryPoints: [path.join(root, 'src/shared/normalize.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outfile: outFile,
  logLevel: 'warning',
})

const timeFile = path.join(outDir, 'time.mjs')
await build({
  entryPoints: [path.join(root, 'src/shared/time.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outfile: timeFile,
  logLevel: 'warning',
})

const normalize = await import(`${pathToFileURL(outFile).href}?t=${Date.now()}`)
const time = await import(`${pathToFileURL(timeFile).href}?t=${Date.now()}`)
const checks = []
const check = (label, ok, detail = '') => { checks.push([label, ok]); console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')) }

const items = normalize.normalizeItems([{ exerciseId: 'plank', duration: 45, sets: 2, rest: 90, feeling: '吃力' }])
check('items 保留持续时间', items.length === 1 && items[0].duration === 45)
check('items 把 rest 折成 restSeconds', items[0].restSeconds === 90)
check('items 保留感受', items[0].feeling === '吃力')

const plans = [
  normalize.normalizePlan({ id: 'p1', date: '2026-12-02', name: '早', checkedIn: true, items: [{ exerciseId: 'pushup', reps: 10, sets: 3 }] }, { client: true }),
  normalize.normalizePlan({ id: 'p2', date: 'bad-date', name: '晚', done: true, items: [] }),
]
// 旧版只写了 checkedIn，客户端渲染必须认这个字段
check('plans 认 checkedIn（client 模式）', plans[0].done === true)
check('plans 认 done', plans[1].done === true)
check('plans 归一日日期', /^\d{4}-\d{2}-\d{2}$/.test(plans[1].date), plans[1].date)

const logs = normalize.normalizeData({ logs: [{ id: 'l1', date: '2026-12-02', planName: '早', items: [{ exerciseId: 'squat', reps: 20, sets: 2 }] }] }, { client: true })
check('normalizeData 保留 logs', logs.logs.length === 1 && logs.logs[0].planName === '早')

const bad = normalize.normalizeData(null)
check('空数据退化成空结构', Array.isArray(bad.plans) && bad.plans.length === 0 && Array.isArray(bad.templates))

// —— 时间口径：记录必须是 UTC+8，带偏移量，且能跨旧 UTC 数据换算 ——
const fixed = Date.UTC(2026, 11, 3, 2, 36, 20) // 2026-12-03T02:36:20Z = 2026-12-03 10:36:20 +08:00
check('nowIso 用 +08:00', time.isoWithOffset(fixed) === '2026-12-03T10:36:20+08:00', time.isoWithOffset(fixed))
check('nowIso 可显式要 UTC', time.isoWithOffset(fixed, 0) === '2026-12-03T02:36:20+00:00', time.isoWithOffset(fixed, 0))
check('formatDateTime 把旧 Z 串换成 +8', time.formatDateTime('2026-12-03T02:36:20.000Z') === '2026-12-03 10:36', time.formatDateTime('2026-12-03T02:36:20.000Z'))
check('formatDateTime 坏值原样返回', time.formatDateTime('不是时间') === '不是时间')
check('formatTime 只取时分', time.formatTime('2026-12-03T02:36:20.000Z') === '10:36', time.formatTime('2026-12-03T02:36:20.000Z'))
check('formatTime 坏值给空串', time.formatTime('不是时间') === '', JSON.stringify(time.formatTime('不是时间')))
check('nowDateKey 是 +8 日历日', /^\d{4}-\d{2}-\d{2}$/.test(time.nowDateKey()), time.nowDateKey())
check('nowIso 带真实偏移后缀', /\+08:00$/.test(time.nowIso()), time.nowIso())
// 归一化后新记录的时间戳不能是 Z 结尾
const fresh = normalize.normalizeLog({ id: 'l9', date: '2026-12-03', planName: '夜间', items: [] })
check('归一化写入 +08:00 时间戳', /\+08:00$/.test(fresh.checkinAt), fresh.checkinAt)

const failed = checks.filter(([, ok]) => !ok)
console.log(failed.length === 0 ? `norm-check: ${checks.length}/${checks.length} 通过` : `norm-check: ${failed.length} 项失败`)
if (failed.length > 0) process.exitCode = 1
if (!process.env.KEEP_TMP) {
  fs.rmSync(outFile, { force: true })
  fs.rmSync(timeFile, { force: true })
}
void os
