/**
 * 端到端“插件能否被正确接纳”自检：在 worker 里跑一个真 Cordis Loader，
 * 用真实的 import() 加载 scripts/client.js，再核对三件事：
 *   1. Cordis 解析插件时可以接受我们的导出表（只有 inject + apply）；
 *   2. factory 在 materialize 时能从模块表 require('react') 并绑定；
 *   3. apply(ctx) 真的注册了 sidebar.panellist 与 main 两个槽位。
 *
 * 用法：node tools/loader-check.mjs [要检查的 client.js 路径]
 * 依赖：node_modules/@deepseek-ai/{cordis,cosmokit}（被 .gitignore 忽略，从 app.asar 解出）：
 *   node -e "const a=require('./tools/asar.mjs')" 之后用 a.readText 取
 *   dsh/node_modules/@deepseek-ai/cordis/lib/index.js 与 package.json 落盘即可（cosmokit 同理）。
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'

const root = path.resolve(import.meta.dirname, '..')
const clientFile = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'scripts/client.js')
const vendor = path.join(root, 'node_modules', '@deepseek-ai', 'cordis')

if (!fs.existsSync(vendor)) {
  console.log('skip 未安装 @deepseek-ai/cordis，跳过（npm i --no-save @deepseek-ai/cordis 后可用）')
  process.exit(0)
}

const WORKER = `
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'

const [clientFile, vendorUrl] = process.argv.slice(2)
const cordis = await import(pathToFileURL(vendorUrl).href)
const { Context } = cordis

const stubReact = {
  Fragment: 'F',
  createElement: (type, props) => ({ type, props }),
  useState: (value) => [value, () => undefined],
  useEffect: () => undefined,
  useMemo: (factory) => factory(),
  useRef: (value) => ({ current: value }),
  useLayoutEffect: () => undefined,
  useCallback: (fn) => fn,
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}

const registered = []
let definition = null
globalThis.window = {
  __ModuleLoader__: {
    load: (value) => { definition = value },
  },
  setTimeout: () => undefined,
  addEventListener: () => undefined,
}
globalThis.document = {
  baseURI: 'http://127.0.0.1:1/',
  head: { appendChild: () => undefined },
  createElement: () => ({ setAttribute: () => undefined, appendChild: () => undefined, textContent: '' }),
  getElementById: () => null,
  querySelector: () => null,
}
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: { version: 1, templates: [], plans: [], logs: [], exercises: [] } }) })

// 模块表：require('react') 交给 stub，其余一律报错（模拟真实模块表）
const requireFromTable = (specifier) => {
  if (specifier === 'react') return stubReact
  throw new Error('client-modules: require("' + specifier + '") missed the module table')
}

await import(pathToFileURL(clientFile).href)
if (!definition) throw new Error('client.js 没有调用 __ModuleLoader__.load')
const plugin = definition.factory(requireFromTable)

// 1) Cordis 的解析规则：函数 或 带 apply 的对象 才算插件
const isApplicable = (value) => typeof value === 'function' || (typeof value === 'object' && value !== null && typeof value.apply === 'function')
if (!isApplicable(plugin)) throw new Error('Cordis 拒绝了这个插件对象（导出表不合法）')

// 2) 真 Cordis Context 里应用一次（inject 的三个服务必须先被 provide，否则 fiber 停在 pending）
const ctx = new Context()
const slotsStub = {
  inject: (key, fn) => {
    if (typeof key !== 'string') throw new Error('slots.inject(key, cb) 的第一个参数必须是槽位名字符串，收到 ' + JSON.stringify(key))
    fn()
    return () => undefined
  },
  register: (options) => { registered.push(options.name + '/' + (options.key || options.id)); return () => undefined },
  entries: () => [],
  injected: () => [],
}
const localeStub = { register: () => () => undefined, get: () => '' }
ctx.plugin({
  name: 'stub-services',
  apply (inner) {
    inner.provide('slots', slotsStub)
    inner.provide('locale', localeStub)
    inner.provide('layout', { slots: slotsStub })
  },
})
await Promise.resolve()

const fiber = ctx.plugin(plugin)
await fiber
const state = fiber.state
const result = {
  state,
  registered,
  reactBound: Boolean(globalThis.window.__keepFitDebug),
}
console.log('RESULT ' + JSON.stringify(result))
`

const workerFile = path.join(root, '.tmp', 'loader-worker.mjs')
fs.mkdirSync(path.dirname(workerFile), { recursive: true })
fs.writeFileSync(workerFile, WORKER, 'utf8')

const child = spawn(process.execPath, [workerFile, clientFile, path.join(vendor, 'lib', 'index.js')], { cwd: root })
let out = ''
let err = ''
child.stdout.on('data', (c) => { out += c })
child.stderr.on('data', (c) => { err += c })
child.on('close', (code) => {
  const line = out.split(/\r?\n/).find((row) => row.startsWith('RESULT '))
  let failed = 0
  const check = (ok, label, detail = '') => {
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`)
  }
  if (!line) {
    check(false, 'worker 跑通', (err || out).trim().split(/\r?\n/).slice(-4).join(' | '))
  } else {
    const result = JSON.parse(line.slice(7))
    check(result.state === 2 || result.state === 'active', 'Cordis 里插件状态 = active(2)', String(result.state))
    check(result.registered.includes('sidebar.panellist/dsh-keep-fit'), '注册 sidebar.panellist/dsh-keep-fit', result.registered.join(', '))
    check(result.registered.includes('main/dsh-keep-fit'), '注册 main/dsh-keep-fit', '')
  }
  console.log(failed === 0 ? 'loader-check: 全部通过' : `loader-check: ${failed} 项失败`)
  process.exitCode = failed === 0 ? 0 : 1
})
