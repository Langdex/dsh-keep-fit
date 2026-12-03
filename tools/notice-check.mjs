/**
 * 「检查更新」提示条自动消失的自检。
 *
 * 为什么单独写一个：render-check 里的假 React 让 useEffect 立即执行、也不重渲染，
 * 只能证明结构对，证明不了「5 秒后消息真的没了」。这里用一个记录调用的小 React
 * 把 useState 的 setter 盯住，再用假时钟把定时器快进，直接看 setter 收到了什么。
 *
 * 「检查更新」是按钮点击后才会跑的逻辑，所以测试里要顺着元素树找到那颗按钮、
 * 调它的 onClick——而不是只渲染一次就断言（那样什么都不会发生）。
 *
 * 用法：node tools/notice-check.mjs
 */
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const source = fs.readFileSync(path.join(root, 'scripts/client.js'), 'utf8')

const checks = []
const check = (label, ok, detail = '') => {
  checks.push([label, ok, detail])
  console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label + (detail ? ' — ' + detail : ''))
}

/** 假时钟：记下每次 setTimeout 的延迟与回调，测试里手动快进。 */
let timers = []
const fakeSetTimeout = (fn, delay) => {
  const id = { fn, delay, killed: false }
  timers.push(id)
  return id
}
const fakeClearTimeout = (id) => {
  if (id) id.killed = true
}

const cleared = []
let cursor = 0
const slots = []
// PluginHeader 里的 useState 顺序：meta / about / checking / result / failed
const RESULT_SLOT = 3
const FAILED_SLOT = 4
const React = {
  Fragment: 'Fragment',
  createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
  useState(initial) {
    const index = cursor++
    if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial
    const setter = (next) => {
      const value = typeof next === 'function' ? next(slots[index]) : next
      // 命名槽位方便读；其余槽位按序号记下，HistoryView 的提示条是它自己的第 3 个 state（序号 2）
      cleared.push({ slot: index === RESULT_SLOT ? 'result' : index === FAILED_SLOT ? 'failed' : index, value })
      slots[index] = value
    }
    return [slots[index], setter]
  },
  useEffect: (fn) => {
    const cleanup = typeof fn === 'function' ? fn() : undefined
    if (typeof cleanup === 'function') cleanup()
  },
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
  useRef: (value) => ({ current: value }),
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}
React.default = React

const sandbox = {
  console,
  setTimeout: fakeSetTimeout,
  clearTimeout: fakeClearTimeout,
  URL,
  Blob: class {},
  document: { baseURI: 'http://127.0.0.1:1/', head: { appendChild: () => undefined }, querySelector: () => null, createElement: () => ({ setAttribute: () => undefined, appendChild: () => undefined }), body: { append: () => undefined } },
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: { version: 1, templates: [], plans: [], logs: [], exercises: [] } }) }),
  __keepFitReact: React,
  window: { __ModuleLoader__: { load: (value) => { sandbox.__definition = value } } },
}
sandbox.window.window = sandbox.window
sandbox.window.__keepFitReact = React
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(source, sandbox, { filename: 'client.js' })

const plugin = sandbox.__definition.factory((specifier) => {
  if (specifier === 'react') return React
  throw new Error('require ' + specifier)
})
const layout = { selectPanel() {}, panelInfo: { getSnapshot: () => ({ activePanelId: 'dsh-keep-fit' }) } }
plugin.apply({
  slots: { inject: (_names, fn) => { fn(); return () => undefined }, register: () => () => undefined },
  locale: { register: () => () => undefined, get: () => '' },
  layout,
  get: () => layout,
  effect: (fn) => fn(),
  on: () => () => undefined,
})

const header = sandbox.window.__keepFitDebug && sandbox.window.__keepFitDebug.PluginHeader
check('导出 PluginHeader 供自检使用', typeof header === 'function')
if (typeof header !== 'function') {
  console.log(`notice-check: ${checks.filter(([, ok]) => !ok).length} 项失败`)
  process.exit(1)
}

/** 顺着元素树找「检查更新」那颗按钮（标题/aria-label 是它的稳定标识）。 */
const findButton = (node, out = []) => {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    node.forEach((child) => findButton(child, out))
    return out
  }
  const { type, props, children } = node
  if (type === 'button' && props && (props['aria-label'] === '检查更新' || props.title === '检查更新')) out.push(node)
  ;(children || []).forEach((child) => findButton(child, out))
  if (props && props.children) findButton(props.children, out)
  return out
}

/** 按文案找按钮：HistoryView 用的是内部 Btn 组件，最后渲染成 button。 */
const findHistoryButton = (node, text, out = []) => {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    node.forEach((child) => findHistoryButton(child, text, out))
    return out
  }
  const { type, props, children } = node
  // 假 React 不会执行函数组件，所以 Btn(...) 仍是 { type: Btn, children: ['打开文件'] } 这种形状
  const isButton = type === 'button' || typeof type === 'function'
  if (isButton && children && children.some((child) => child === text)) out.push(node)
  ;(children || []).forEach((child) => findHistoryButton(child, text, out))
  if (props && props.children) findHistoryButton(props.children, text, out)
  return out
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 5))

/** 渲染一次并点「检查更新」；response 决定这次是成功还是抛错。 */
let response = null
const clickCheck = () => {
  cursor = 0
  slots.length = 0
  cleared.length = 0
  timers = []
  const tree = header({
    title: '健身打卡',
    fetchJson: async () => {
      if (typeof response === 'function') return response()
      return response
    },
  })
  const buttons = findButton(tree)
  if (buttons.length === 0) throw new Error('没找到「检查更新」按钮')
  buttons[0].props.onClick()
}

// —— 场景 1：写接口报错（就是截图里那条「GitHub 接口限流了」） ——
response = () => {
  throw new Error('GitHub 接口限流了，过一会儿再试')
}
clickCheck()
await flush()
const failTimer = timers.filter((timer) => timer.delay === 5000 && !timer.killed)
check('失败提示排了 5 秒的定时器', failTimer.length === 1, timers.map((t) => `${t.delay}ms`).join(','))
failTimer.forEach((timer) => timer.fn())
check('5 秒后失败提示被清空', cleared.some((entry) => entry.slot === 'failed' && (entry.value === null || entry.value === '')), JSON.stringify(cleared))

// —— 场景 2：查到了版本（正常结果也要自己消失，不然一直挂在标题下） ——
response = { ok: true, current: '1.0.0', latest: '1.0.2', hasUpdate: true, url: 'https://example.com', checkedAt: '' }
clickCheck()
await flush()
const okTimer = timers.filter((timer) => timer.delay === 5000 && !timer.killed)
check('成功结果也排了 5 秒的定时器', okTimer.length === 1, timers.map((t) => `${t.delay}ms`).join(','))
okTimer.forEach((timer) => timer.fn())
check('5 秒后结果被清空', cleared.some((entry) => entry.slot === 'result' && entry.value === null), JSON.stringify(cleared))

// —— 场景 3：连点两次「检查更新」，旧的定时器要被取消，不能把新提示提前清掉 ——
response = { ok: true, current: '1.0.0', latest: '1.0.1', hasUpdate: true, url: '', checkedAt: '' }
cursor = 0
slots.length = 0
cleared.length = 0
timers = []
const tree3 = header({
  title: '健身打卡',
  fetchJson: async () => response,
})
const button3 = findButton(tree3)[0]
button3.props.onClick()
await flush()
response = { ok: false, error: '连 GitHub 超时了', current: '1.0.0', latest: '', hasUpdate: false, url: '', checkedAt: '' }
button3.props.onClick()
await flush()
const live = timers.filter((timer) => timer.delay === 5000 && !timer.killed)
check('连点两次只保留最新一个定时器', live.length === 1, `排了 ${timers.length} 个，还活着 ${live.length} 个`)

// —— 场景 4：历史分页「打开文件」的提示也要 5 秒消失 ——
const historyView = sandbox.window.__keepFitDebug && sandbox.window.__keepFitDebug.HistoryView
check('导出 HistoryView 供自检使用', typeof historyView === 'function')
if (typeof historyView === 'function') {
  cursor = 0
  slots.length = 0
  cleared.length = 0
  timers = []
  const historyTree = historyView({
    data: { version: 1, templates: [], plans: [], logs: [{ id: 'l1', date: '2026-12-03', planName: '晚间', items: [], checkinAt: '' }], exercises: [] },
    onChanged: () => undefined,
    mutate: async () => ({ ok: true, message: '' }),
    fetchJson: async () => ({ launched: true, path: 'C:\\Users\\Administrator\\.dsh\\dsh-keep-fit' }),
  })
  const revealBtn = findHistoryButton(historyTree, '打开文件')[0]
  if (!revealBtn) throw new Error('没找到「打开文件」按钮')
  revealBtn.props.onClick()
  await flush()
  const revealTimer = timers.filter((timer) => timer.delay === 5000 && !timer.killed)
  check('打开文件提示排了 5 秒的定时器', revealTimer.length === 1, timers.map((t) => `${t.delay}ms`).join(','))
  revealTimer.forEach((timer) => timer.fn())
  check(
    '5 秒后打开文件提示被清空',
    // HistoryView 的提示条是它的第 3 个 state（序号 2）
    cleared.some((entry) => entry.slot === 2 && entry.value === null),
    JSON.stringify(cleared.slice(-3)),
  )
}

// —— 场景 5：源码级兜底——所有分页的提示都必须走同一个 useAutoNotice ——
const viewFiles = ['TodayView', 'TemplatesView', 'StatsView', 'HistoryView']
const lacking = viewFiles.filter((name) => {
  const text = fs.readFileSync(path.join(root, 'src/client/views', name + '.ts'), 'utf8')
  return !/useAutoNotice<\{ tone: 'ok' \| 'err'; text: string \}>/.test(text)
})
check('四个分页的提示都走 useAutoNotice', lacking.length === 0, lacking.join(',') || 'TodayView/TemplatesView/StatsView/HistoryView')

const shellSource = fs.readFileSync(path.join(root, 'src/client/shell.ts'), 'utf8')
check('数据仓错误也 5 秒后消失', /useAutoNotice<string>\(\)/.test(shellSource) && shellSource.includes('errorNotice'))

const failed = checks.filter(([, ok]) => !ok)
console.log(failed.length === 0 ? `notice-check: ${checks.length}/${checks.length} 通过` : `notice-check: ${failed.length} 项失败`)
