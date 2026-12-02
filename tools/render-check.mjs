/**
 * 客户端自检（不依赖浏览器）：在 vm 里跑 scripts/client.js，
 * 用假 React + 假 window 验证模块装配、槽位注册与面板渲染。
 *
 * 为什么需要它：client.js 是 esbuild 打出来的 IIFE，之前只靠 `node --check`
 * 语法通过并不能证明“能装配、能渲染”，历史上出过入口悄悄消失、面板空白的事故。
 *
 * 用法：node tools/render-check.mjs
 */
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const clientFile = path.join(root, 'scripts/client.js')
const source = fs.readFileSync(clientFile, 'utf8')

let cursor = 0
const hookStore = []
const React = {
  Fragment: 'Fragment',
  createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
  useState(initial) {
    const index = cursor++
    if (!(index in hookStore)) hookStore[index] = typeof initial === 'function' ? initial() : initial
    return [hookStore[index], (next) => { hookStore[index] = typeof next === 'function' ? next(hookStore[index]) : next }]
  },
  useEffect: (fn) => { if (typeof fn === 'function') fn() },
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  useRef: (value) => ({ current: value }),
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}
React.default = React

// 让 fetch 与 store 的 await 能跑完：先放行微任务，再渲染。
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const state = {
  ok: true,
  data: {
    version: 1,
    index: 0,
    updatedAt: '',
    exercises: [],
    templates: [{ id: 't1', name: '晨练', note: '', items: [{ exerciseId: 'pushup', reps: 10, sets: 3, rest: 120, feeling: '正常' }] }],
    plans: [
      { id: 'p1', date: today, name: '今日 A', note: '', done: true, doneAt: 'now', items: [{ id: 'i1', exerciseId: 'plank', duration: 60, sets: 3, rest: 120, feeling: '正常' }] },
      { id: 'p2', date: today, name: '今日 B', note: '', items: [{ id: 'i2', exerciseId: 'pushup', reps: 15, sets: 4, rest: 120, feeling: '正常' }] },
    ],
    logs: [{ id: 'l1', planId: 'p1', planName: '今日 A', date: today, doneAt: 'now', items: [{ exerciseId: 'plank', duration: 60, sets: 3, rest: 120, feeling: '正常' }] }],
  },
}

let definition = null
const consoleLines = []
const sandbox = {
  console: { ...console, info: (...args) => consoleLines.push(['info', ...args]), warn: (...args) => consoleLines.push(['warn', ...args]), error: (...args) => consoleLines.push(['error', ...args]) },
  setTimeout,
  clearTimeout,
  URL,
  Blob: class { constructor(parts) { this.parts = parts } },
  document: {
    baseURI: 'http://127.0.0.1:3934/',
    head: { appendChild: () => undefined },
    querySelector: () => null,
    createElement: () => ({ setAttribute: () => undefined, appendChild: () => undefined, click: () => undefined, remove: () => undefined, textContent: '', style: {} }),
    body: { append: () => undefined },
  },
  fetch: async () => ({ ok: true, status: 200, json: async () => state }),
  __keepFitReact: React,
  window: { __ModuleLoader__: { load: (value) => { definition = value } } },
}
sandbox.window.window = sandbox.window
sandbox.window.__keepFitReact = React
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox, { filename: 'client.js' })

const checks = []
const check = (label, ok, detail = '') => { checks.push([label, ok, detail]); console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : '')) }

check('loader.__ModuleLoader__.load called', Boolean(definition), definition ? `id=${definition.id}` : '')
if (!definition) process.exit(1)

const plugin = definition.factory((specifier) => {
  if (specifier === 'react') return React
  throw new Error('require ' + specifier)
})
// 平台契约：导出只有 inject（数据）+ apply（入口）；组件走 window.__keepFitDebug
check('factory returns plugin', Boolean(plugin && plugin.apply && plugin.inject), Object.keys(plugin || {}).join(','))

const registered = []
const layout = { selectPanel() {}, panelInfo: { getSnapshot: () => ({ activePanelId: 'dsh-keep-fit' }) } }
const ctx = {
  slots: { inject: (names, fn) => { fn(); return () => undefined }, register: (option, component) => { registered.push({ option, component }); return () => undefined } },
  locale: { register: () => () => undefined, get: () => '' },
  layout,
  get: () => layout,
  effect: (fn) => { const dispose = fn(); return () => (typeof dispose === 'function' ? dispose() : undefined) },
  on: () => () => undefined,
}
plugin.apply(ctx)
check('sidebar.panellist registered', registered.some((entry) => entry.option.name === 'sidebar.panellist' && entry.option.id === 'dsh-keep-fit'))
check('main panel registered', registered.some((entry) => entry.option.name === 'main' && entry.option.key === 'dsh-keep-fit'))

const main = registered.find((entry) => entry.option.name === 'main')
const renderDepth = { value: 0 }
const walk = (node, out) => {
  if (node === null || node === undefined || node === false) return out
  if (typeof node === 'string' || typeof node === 'number') { out.push(String(node)); return out }
  if (Array.isArray(node)) { node.forEach((child) => walk(child, out)); return out }
  const { type, props, children } = node
  const kids = (children || []).concat(props && props.children !== undefined ? [props.children] : [])
  if (typeof type === 'function') {
    if (++renderDepth.value > 600) throw new Error('too deep at ' + (type.name || 'anon'))
    try { return walk(type(Object.assign({}, props, { children: kids })), out) } finally { renderDepth.value -= 1 }
  }
  if (type === 'Fragment') { kids.forEach((child) => walk(child, out)); return out }
  if (type === 'select' || type === 'input') { out.push(`[${type}:${props.value}]`); return out }
  if (type === 'button') out.push('{btn:' + kids.map(String).join('') + '}')
  kids.forEach((child) => walk(child, out))
  return out
}

cursor = 0
hookStore.length = 0
// 第一次渲染触发 store.refresh()（异步），放行后再渲染一次才能看到数据。
try { walk(React.createElement(main.component, {}), []) } catch { /* 首次渲染只为了启动加载 */ }
await flush()
await flush()
cursor = 0
hookStore.length = 0
let rendered = ''
try {
  rendered = walk(React.createElement(main.component, {}), []).join(' ').replace(/\s+/g, ' ').trim()
  check('panel renders', rendered.length > 0, rendered.slice(0, 160))
} catch (error) {
  check('panel renders', false, String(error && error.stack || error))
}

check('today plan shown', rendered.includes('今日 A') || rendered.includes('今日 B'))
check('checkin state shown', rendered.includes('已打卡') && rendered.includes('未打卡'))
check('four tabs present', ['今日计划', '计划模板', '统计', '历史'].every((label) => rendered.includes(label)))

// 侧栏图标：必须是 16/18 的 svg，且文件名对齐取决于宽度
const icon = registered.find((entry) => entry.option.name === 'sidebar.panellist')
if (icon) {
  const node = icon.component({ size: 16, active: false })
  check('panel icon svg 16×16', node && node.props && node.props.width === 16 && node.props.height === 16, JSON.stringify(node && node.props && { w: node.props.width, c: node.props.className }))
  const wide = icon.component({ size: 18, active: true })
  check('panel icon follows size prop', wide && wide.props && wide.props.width === 18)
  check('panel icon has no wrapper button', node && node.type === 'svg')
}

// 源码级约束：视图组件里不能出现裸 request(/mutate(（历史上踩过三次）
const views = [...source.matchAll(/function ([A-Z]\w*)\(props\)/g)].map((match) => match[1])
let bare = 0
for (const name of views) {
  const start = source.indexOf(`function ${name}(props)`)
  const next = source.indexOf('\n  function ', start + 10)
  const body = source.slice(start, next > 0 ? next : undefined)
  const hits = [...body.matchAll(/(^|[^.\w])request\(/g)].length
  if (hits > 0) { bare += hits; console.log(`  ${name} 用了裸 request() ×${hits}`) }
}
check('views use store aliases', bare === 0, `${views.length} 个组件`)

const errors = consoleLines.filter((line) => line[0] === 'error')
check('no console errors', errors.length === 0, errors.map((line) => String(line[1])).join(' | '))

const failed = checks.filter(([, ok]) => !ok)
console.log(failed.length === 0 ? `render-check: ${checks.length}/${checks.length} 通过` : `render-check: ${failed.length} 项失败`)
if (failed.length > 0) process.exitCode = 1
