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
  window: {
    __ModuleLoader__: { load: (value) => { definition = value } },
    // 记下挂到 window 上的监听器：Esc 关闭这类行为只能真的派发事件才验得出来
    __listeners: [],
    addEventListener(type, handler) { this.__listeners.push({ type, handler }) },
    removeEventListener(type, handler) { this.__listeners = this.__listeners.filter((item) => item.type !== type || item.handler !== handler) },
  },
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
// 切到英文再渲染一次：语言设置存在数据文件里，refresh() 会在 setState 前改模块级语言，
// 所以不需要刷新页面就该整屏换语言（这是「手动切换立即生效」的验收点）。
state.data.settings = { locale: 'en' }
try { await sandbox.window.__keepFitStore.refresh() } catch (error) { check('en refresh', false, String(error && error.message)) }
await flush()
await flush()
cursor = 0
hookStore.length = 0
let renderedEn = ''
try {
  renderedEn = walk(React.createElement(main.component, {}), []).join(' ').replace(/\s+/g, ' ').trim()
} catch (error) {
  check('en panel renders', false, String(error && error.stack || error))
}
check('切到英文后标题变成 Keep Fit', renderedEn.includes('Keep Fit'), renderedEn.slice(0, 120))
check('切到英文后四个分页都是英文', ['Today', 'Templates', 'Stats', 'History'].every((label) => renderedEn.includes(label)))
check('切到英文后不再出现中文分页名', !['今日计划', '计划模板'].some((label) => renderedEn.includes(label)))
check('英文界面里训练项目也翻译了', renderedEn.includes('Push-up') || renderedEn.includes('Plank'), renderedEn.match(/(Push-up|Plank)/g)?.join(',') || '')
check('切换按钮在英文界面显示中文', renderedEn.includes('中文'))
// 「关于」里的描述来自 package.json（数据），也要过 tText 才会翻
const debugEn = sandbox.window.__keepFitDebug
if (debugEn && typeof debugEn.AboutDialog === 'function') {
  cursor = 0
  hookStore.length = 0
  const metaEn = {
    name: '@langdex/dsh-keep-fit',
    version: '1.2.3',
    description: '健身打卡：每日训练计划、模板复用、日/周/月与训练项目统计，支持导出 Markdown。',
    license: 'MIT',
    repository: 'Langdex/dsh-keep-fit',
  }
  const aboutEn = walk(debugEn.AboutDialog({ meta: metaEn, title: 'Keep Fit', icon: null, onClose: () => {} }), []).join(' ').replace(/\s+/g, ' ')
  check('英文界面里「关于」的描述也翻译了', aboutEn.includes('Keep Fit: daily workout plans'), aboutEn.slice(0, 160))
  check('英文「关于」里没有中文描述', !aboutEn.includes('每日训练计划'))
} else {
  check('英文界面里「关于」的描述也翻译了', false, '__keepFitDebug.AboutDialog is missing')
}
state.data.settings = { locale: '' }
// 后面的历史/统计断言还是中文口径，切回来并让 store 真的刷新一次（改 state 不会自己触发）
await sandbox.window.__keepFitStore.refresh()
await flush()
await flush()

// 列表里的项目徽标统一成「项目 个数 × 组数」：今日计划的平板支撑按秒、俯卧撑按个，
// 模板/历史走同一个 itemTitle，三处文案不该再各写一套（曾经模板只剩「正常」两个字）
check('today pills show 项目 个数 × 组数', rendered.includes('俯卧撑 15 个 × 4 组') && rendered.includes('平板支撑 60 秒 × 3 组'), rendered.match(/\u62BC\u5367\u6491[^ ]*/)?.[0] || '')
check(
  'three lists share itemTitle',
  ['TemplatesView', 'TodayView', 'HistoryView'].every((name) => {
    const start = source.indexOf('function ' + name)
    const body = source.slice(start, start + 20000)
    return body.includes('itemTitle(') || body.includes('logItems(')
  }),
)

// 历史列表项：左边「计划日期 + 计划名称」，右边只留打卡时分
// （以前右边是 `日期 · 日期 时间`，日期重复了两遍）
const historyViewForRow = sandbox.window.__keepFitDebug && sandbox.window.__keepFitDebug.HistoryView
if (typeof historyViewForRow === 'function') {
  cursor = 0
  hookStore.length = 0
  const rowTree = historyViewForRow({
    data: {
      logs: [{ id: 'l1', planId: 'p1', planName: '每日训练 A', date: '2026-12-03', items: [], checkinAt: '2026-12-03T13:43:00+08:00' }],
    },
    onChanged: () => undefined,
    mutate: async () => ({ ok: true, message: '' }),
    fetchJson: async () => ({ launched: true, path: '' }),
  })
  const row = walk(rowTree, []).join(' ').replace(/\s+/g, ' ').trim()
  check('history row 左侧是日期 + 名称', row.includes('2026-12-03 每日训练 A'), row.slice(0, 120))
  check('history row 右侧是「打卡时间 HH:mm」', row.includes('打卡时间 13:43') && !row.includes('2026-12-03 · 2026-12-03'), row.slice(0, 120))
} else {
  check('history row 左侧是日期 + 名称', false, '__keepFitDebug.HistoryView is missing')
}

// 顶部信息条与「关于」：包名/仓库/许可必须真的渲染出来（读的是 plugin.info）
const debug = sandbox.window.__keepFitDebug
const aboutDialog = debug && debug.AboutDialog
if (typeof aboutDialog === 'function') {
  cursor = 0
  hookStore.length = 0
  const meta = { name: '@langdex/dsh-keep-fit', version: '1.2.3', description: '健身打卡', license: 'MIT', repository: 'Langdex/dsh-keep-fit' }
  const node = aboutDialog({ meta, title: '健身打卡', icon: null, onClose: () => {} })
  const text = walk(node, []).join(' ').replace(/\s+/g, ' ')
  check('about 显示包名', text.includes('@langdex/dsh-keep-fit'), text.slice(0, 120))
  check('about 显示仓库与许可', text.includes('Langdex/dsh-keep-fit') && text.includes('MIT'))

  // Esc 关闭：真派发一次 keydown，看 onClose 有没有被叫到
  let closed = 0
  cursor = 0
  hookStore.length = 0
  sandbox.window.__listeners = []
  aboutDialog({ meta, title: '健身打卡', icon: null, onClose: () => { closed += 1 } })
  const keyHandlers = sandbox.window.__listeners.filter((item) => item.type === 'keydown')
  check('about 挂上了 keydown 监听', keyHandlers.length > 0, `${sandbox.window.__listeners.length} 个监听器`)
  keyHandlers.forEach((item) => item.handler({ key: 'Escape', preventDefault() {} }))
  check('about 按 Esc 会关闭', closed > 0, `onClose 调用 ${closed} 次`)
  // 别的键不能被当成关闭
  closed = 0
  keyHandlers.forEach((item) => item.handler({ key: 'a', preventDefault() {} }))
  check('about 按其它键不关闭', closed === 0)
} else {
  check('about 显示包名', false, '__keepFitDebug.AboutDialog is missing')
}

// 顶部信息条：名称/版本/包名/两个操作必须在产物里（meta 由宿主 plugin.info 提供，
// 假 React 里 useEffect 不会真的跑，所以这里只断言结构存在，不依赖异步取数）
check(
  '顶部信息条结构完整',
  ['kf-headline', 'kf-title', 'kf-badge', 'kf-pkg', 'kf-iconbtn', '\\u68C0\\u67E5\\u66F4\\u65B0'].every((token) => source.includes(token)),
)

// 横向条形图：track/fill 都是 span，inline 元素上的 width/height 会被忽略，
// 曾经因此「柱子全空、只剩一条灰槽」。这里守住 display:block。
check(
  '横向条形图的填充块是 block',
  /\.kf-bar-fill \{[^}]*display: block/.test(source) && /\.kf-bar-track \{[^}]*display: block/.test(source),
)

// 统计页只保留横向条形图：竖图已删（按月 30 天不好读），列表要有滚动区
check('统计页没有竖向柱图容器', !/\.kf-bars \{/.test(source) && !source.includes('kf-bars'))
check('横向列表有滚动区', /\.kf-bar-scroll \{[^}]*overflow-y: auto/.test(source) && source.includes('kf-bar-scroll'))
// 导出按钮在页头：与基准日同一张 2×2 网格里，右列上边是基准日、下边是导出按钮
const topAt = source.lastIndexOf('kf-stats-top')
const topBlock = topAt < 0 ? '' : source.slice(topAt, topAt + 2600)
check(
  '统计页导出按钮在右上角',
  topAt >= 0 && topBlock.includes('exportMarkdown') && topBlock.includes('dateKey') && topBlock.includes('kf-anchor-end'),
  '表头网格里应同时有基准日和两个导出按钮，并靠右排列',
)
check('表头网格样式已进样式表', /\.kf-stats-top \{[^}]*display: grid/.test(source) && /\.kf-anchor-end \{[^}]*justify-content: flex-end/.test(source))
check('表头的两列布局有内联兜底', topBlock.includes('gridTemplateColumns: "minmax(0, 1fr) auto"'), '就算样式表没刷新，也不能塌成竖排')
// 样式注入必须每次覆盖：旧版是「有 style 标签就 return」，热更后 JS 新、CSS 旧，网格失效
check('样式注入每次覆盖旧标签', source.includes('existing.textContent !== CSS'))
// 第一行左右各一条分割线：格子按内容宽度收缩，线只画在自己那段内容下面
check('表头第一行两侧各有分割线', /\.kf-stats-top > :nth-child\(-n \+ 2\) \{[^}]*border-bottom/.test(source), '左右两条线要分别落在标签与基准日下方')
check('表头格子按内容宽度对齐', /\.kf-stats-top > :nth-child\(even\) \{ justify-self: end; \}/.test(source))
// 曾经栽在这里：.kf-stats-top .kf-tabs 的 border-bottom: 0 与 nth-child 规则同权重且更靠后，把左侧分割线整条吃掉
check('没有同权重覆盖分割线的规则', !/\.kf-stats-top \.kf-tabs \{[^}]*border-bottom/.test(source), '左列本身就是 .kf-tabs，不要再给它写 border-bottom: 0')
check('标签按钮不被容器拉伸', /\.kf-tabs \{[^}]*align-items: center/.test(source), '容器比按钮高时默认 stretch 会把第一行按钮撑高')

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
