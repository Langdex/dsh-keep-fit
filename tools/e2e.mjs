/**
 * 端到端自检：真的走一遍插件后端（HTTP），再从前端 store 的角度看结果。
 *
 * 前置：DSH 正在运行且 dsh-keep-fit 插件已加载。端口每次启动可能变，
 * 所以从 DSH 的 127.0.0.1 地址推断，或用第一个参数显式给：
 *
 *   node tools/e2e.mjs 4498
 *
 * 只想跑接口（不开前端）时加 --api-only。
 */
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import http from 'node:http'

const args = process.argv.slice(2)
const portArg = args.find((value) => /^\d+$/.test(value))
const PORT = Number(portArg || 4498)
const BASE = `http://127.0.0.1:${PORT}`
const apiOnly = args.includes('--api-only')
const root = path.resolve(import.meta.dirname, '..')

const checks = []
const check = (label, ok, detail = '') => { checks.push([label, ok]); console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')) }

function request(pathname, body) {
  const options = { host: '127.0.0.1', port: PORT, path: '/dsh-keep-fit-api/' + pathname, method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' } }
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let raw = ''
      res.on('data', (chunk) => (raw += chunk))
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, json: JSON.parse(raw) })
        } catch (error) {
          reject(new Error(`${pathname}: 非 JSON 响应 (${res.statusCode}) ${raw.slice(0, 120)}`))
        }
      })
    })
    req.on('error', reject)
    if (body) req.write(JSON.stringify(body))
    req.end()
  })
}

const initial = await request('state')
check('GET /state', initial.status === 200 && initial.json.ok === true, `status=${initial.status}`)
if (initial.status !== 200) {
  console.error(`\n无法连到 ${BASE}，插件是否已加载？用 node tools/e2e.mjs <端口> 指定。`)
  process.exit(1)
}

const today = new Date()
const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
const name = `E2E 打卡验证 ${Date.now()}`
const planBody = { plan: { date, name, note: '临时', items: [{ exerciseId: 'pushup', reps: 10, sets: 2, restSeconds: 120, feeling: '正常' }] } }

const saved = await request('plan.save', planBody)
check('plan.save', saved.status === 200 && saved.json.ok === true, JSON.stringify(saved.json).slice(0, 120))
const planId = saved.json.plan && saved.json.plan.id

const checked = await request('plan.checkin', { id: planId })
check('plan.checkin', checked.status === 200 && checked.json.ok === true)
const afterCheckin = await request('state')
const planRow = (afterCheckin.json.data.plans || []).find((plan) => plan.id === planId)
const logRow = (afterCheckin.json.data.logs || []).find((log) => log.planId === planId && log.date === date)
check('打卡后 done/doneAt', Boolean(planRow && planRow.done === true && planRow.doneAt), planRow ? String(planRow.doneAt) : 'missing')
check('打卡写入训练记录', Boolean(logRow), logRow ? logRow.planName : 'missing')

const exported = await request(`stats.export?scope=week&anchor=${date}&by=time&format=json`)
check('stats.export 返回 markdown', exported.status === 200 && typeof exported.json.markdown === 'string' && exported.json.markdown.length > 50, exported.json.filename || '')

const cancelled = await request('plan.cancel', { id: planId })
check('plan.cancel', cancelled.status === 200 && cancelled.json.ok === true)
const afterCancel = await request('state')
check('撤销后训练记录移除', !(afterCancel.json.data.logs || []).some((log) => log.planId === planId && log.date === date))

const removed = await request('plan.delete', { id: planId })
check('plan.delete', removed.status === 200 && removed.json.ok === true)
const afterDelete = await request('state')
check('删除后计划不再存在', !(afterDelete.json.data.plans || []).some((plan) => plan.id === planId))

// 已打卡的计划被删除：它的打卡记录必须一起消失，否则历史/统计里留下点不开的孤儿
const second = await request('plan.save', { plan: { date, name: `${name} 删除`, note: '临时', items: [{ exerciseId: 'squat', reps: 20, sets: 3, restSeconds: 60, feeling: '正常' }] } })
const secondId = second.json.plan && second.json.plan.id
const secondCheck = await request('plan.checkin', { id: secondId })
check('二次计划打卡', secondCheck.status === 200 && secondCheck.json.ok === true)
const beforeSecondDelete = await request('state')
check('二次打卡写入记录', (beforeSecondDelete.json.data.logs || []).some((log) => log.planId === secondId && log.date === date))
const secondDeleted = await request('plan.delete', { id: secondId })
check('删除已打卡计划返回 removedLogs=1', secondDeleted.status === 200 && secondDeleted.json.ok === true && secondDeleted.json.removedLogs === 1, String(secondDeleted.json.removedLogs))
const afterSecondDelete = await request('state')
check('删除已打卡计划后记录一起消失', !(afterSecondDelete.json.data.logs || []).some((log) => log.planId === secondId))

if (!apiOnly) {
  const source = fs.readFileSync(path.join(root, 'scripts/client.js'), 'utf8')
  let definition = null
  const stubReact = {
    Fragment: 'F',
    createElement: () => null,
    useState: (value) => [value, () => undefined],
    useEffect: () => undefined,
    useMemo: (factory) => factory(),
    useRef: (value) => ({ current: value }),
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  }
  const sandbox = {
    console,
    document: { baseURI: BASE + '/', querySelector: () => null, head: { appendChild: () => undefined }, getElementById: () => null, createElement: () => ({ setAttribute: () => undefined, appendChild: () => undefined, textContent: '' }) },
    setTimeout,
    clearTimeout,
    fetch: async (url, init) => {
      const target = new URL(String(url), BASE)
      const method = (init && init.method) || 'GET'
      const result = await request(target.pathname.replace('/dsh-keep-fit-api/', ''), method === 'POST' ? JSON.parse((init && init.body) || '{}') : null)
      return { ok: result.status >= 200 && result.status < 300, status: result.status, json: async () => result.json }
    },
    window: { __ModuleLoader__: { load: (value) => { definition = value } } },
  }
  sandbox.window.window = sandbox.window
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(source, sandbox, { filename: 'client.js' })
  definition.factory((specifier) => {
    if (specifier === 'react') return stubReact
    throw new Error('missing ' + specifier)
  })
  const store = sandbox.window.__keepFitStore
  await store.refresh()
  check('前端 store 能拉到数据', store.snapshot().loaded === true && store.snapshot().data.plans.length >= 0)
  const refreshResult = await store.mutate('template.save', { template: { name: `E2E 模板 ${Date.now()}`, items: [{ exerciseId: 'squat', reps: 20, sets: 3, restSeconds: 60, feeling: '正常' }] } })
  check('前端 store.mutate 可用', refreshResult.ok === true, refreshResult.message)
  if (refreshResult.ok) {
    const templates = store.snapshot().data.templates
    const created = templates[templates.length - 1]
    if (created) await request('template.delete', { id: created.id })
  }
}

const failed = checks.filter(([, ok]) => !ok)
console.log(failed.length === 0 ? `e2e: ${checks.length}/${checks.length} 通过` : `e2e: ${failed.length} 项失败`)
if (failed.length > 0) process.exitCode = 1
