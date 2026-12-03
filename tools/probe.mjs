/**
 * 入口装配自检：只验证“能装配、能注册、能拉数据”，不渲染面板（渲染见 render-check）。
 *
 * 用法：node tools/probe.mjs
 */
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const file = path.join(root, 'scripts/client.js')
const source = fs.readFileSync(file, 'utf8')

let definition = null
const registrations = []
const consoleLines = []
const sandbox = {
  console: {
    ...console,
    info: (...args) => consoleLines.push(['info', ...args]),
    warn: (...args) => consoleLines.push(['warn', ...args]),
    error: (...args) => consoleLines.push(['error', ...args]),
  },
  document: {
    baseURI: 'http://127.0.0.1:1/',
    querySelector: () => null,
    head: { appendChild: () => undefined },
    createElement: () => ({ setAttribute: () => undefined, appendChild: () => undefined, textContent: '' }),
    getElementById: () => null,
  },
  setTimeout,
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: { version: 1, templates: [], plans: [], logs: [], exercises: [] } }) }),
  window: { __ModuleLoader__: { load: (value) => { registrations.push(value) } } },
}
sandbox.window.window = sandbox.window
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox, { filename: 'client.js' })

const checks = []
const check = (label, ok, detail = '') => { checks.push([label, ok]); console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')) }

// 宿主的模块行 id 就是包名（boot manifest 的 row.id），所以断言要读 package.json，
// 不能写死——改包名时这个自检应该跟着变，而不是逼着代码去迁就旧名字。
const expectedId = JSON.parse(fs.readFileSync(path.join(root, 'scripts/package.json'), 'utf8')).name
// 构建产物会同时注册「包名」与「面板 id」两份（防换包名那次重启丢入口），
// 这里取真正对得上包名的那份继续后面的 factory 检查。
definition = registrations.find((item) => item && item.id === expectedId) || registrations[0] || null
check(
  'client.js 注册到 __ModuleLoader__',
  Boolean(definition && definition.id === expectedId),
  registrations.map((item) => String(item && item.id)).join(', '),
)

const stubReact = {
  Fragment: 'F',
  createElement: () => null,
  useState: (value) => [value, () => undefined],
  useEffect: () => undefined,
  useMemo: (factory) => factory(),
  useRef: (value) => ({ current: value }),
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}
const plugin = definition.factory((specifier) => {
  if (specifier === 'react') return stubReact
  throw new Error('missing ' + specifier)
})
check('factory 返回插件对象', Boolean(plugin && plugin.apply && plugin.inject))
check('inject 声明齐全', Array.isArray(plugin.inject) && ['slots', 'locale', 'layout'].every((key) => plugin.inject.includes(key)), JSON.stringify(plugin.inject))

const registered = []
const ctx = {
  effect: (fn) => { fn(); return () => undefined },
  get: () => undefined,
  locale: { register: () => () => undefined, get: () => '' },
  slots: { inject: (key, fn) => { if (typeof key !== 'string') throw new Error('slots.inject 第一参数必须是字符串: ' + JSON.stringify(key)); fn(); return () => undefined }, register: (option) => { registered.push(option.name + '/' + (option.key || option.id)); return () => undefined } },
}
let applyError = null
try {
  plugin.apply(ctx)
} catch (error) {
  applyError = error
}
check('apply 不抛错', applyError === null, applyError ? String(applyError) : '')
check('注册 sidebar.panellist', registered.includes('sidebar.panellist/dsh-keep-fit'))
check('注册 main', registered.includes('main/dsh-keep-fit'))

// 宿主 React 由模块级委托访问：给 require('react') 一个能记录节点的桩，再把模块 materialize 一次
const stubBox = { ...stubReact, createElement: (type, props) => ({ type, props }) }
const remounted = definition.factory((specifier) => {
  if (specifier === 'react') return stubBox
  throw new Error('missing ' + specifier)
})
check('重复 materialize 不抛错', Boolean(remounted && remounted.apply))
const icon = sandbox.window.__keepFitDebug.PanelIcon({ size: 16 })
check('PanelIcon 返回 svg', Boolean(icon && icon.type === 'svg' && icon.props.width === 16))

const errors = consoleLines.filter((line) => line[0] === 'error' || line[0] === 'warn')
check('没有控制台告警', errors.length === 0, errors.map((line) => String(line[1])).join(' | '))

// 平台契约：模块除 apply 之外只能导出普通数据。导出活函数会被当作 service 注入，
// 报 "invalid injection" —— 运行时日志里是 "1 entry did not activate" + "import failed"。
const liveExports = Object.entries(plugin)
  .filter(([key, value]) => typeof value === 'function' && key !== 'apply')
  .map(([key]) => key)
check('模块只导出可注入的数据（不含多余函数）', liveExports.length === 0, liveExports.join(', '))

const failed = checks.filter(([, ok]) => !ok)
console.log(failed.length === 0 ? `probe: ${checks.length}/${checks.length} 通过` : `probe: ${failed.length} 项失败`)
if (failed.length > 0) process.exitCode = 1
