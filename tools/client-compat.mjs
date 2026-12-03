/**
 * 客户端兼容自检（纯静态扫描 + 正则断言，零依赖）：
 * 宿主深用的是 “factory(require) → 模块导出” 模型，插件只要在这些地方踩线，
 * 就会出现“日志说模块激活了、侧栏却没有入口”的现象。这里把每条线都钉死。
 *
 * 用法：node tools/client-compat.mjs
 */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

let failed = 0
const ok = (label, detail = '') => console.log(`ok   ${label}${detail ? ` — ${detail}` : ''}`)
const bad = (label, detail = '') => {
  failed++
  console.log(`FAIL ${label}${detail ? ` — ${detail}` : ''}`)
}
const check = (cond, label, detail) => (cond ? ok(label, detail) : bad(label, detail))

const pkg = JSON.parse(read('scripts/package.json'))
const decl = pkg.dsh && pkg.dsh.client
check(Boolean(decl), 'dsh.client 声明存在', JSON.stringify(decl || null))
check(decl && decl.platform === 'web', 'dsh.client.platform = web', String(decl && decl.platform))

// 1) external 声明的必须是宿主能 provide 的 seed 包；否则 Cordis 会一直 pending，模块永远不会 apply。
const external = (decl && decl.external) || []
const inject = (decl && decl.inject) || []
check(!external.includes('react'), 'external 不含 react', 'react 不是 client 模块表里的 seed，声明成 external 会让 entry 永远 pending')
for (const name of external) {
  const seedLike = /^@deepseek-ai\//.test(name)
  check(seedLike, `external 是平台包名`, name)
}
for (const name of inject) {
  check(/^@deepseek-ai\//.test(name), 'inject 里的包名合法', name)
}

// 2) 构建产物：不依赖 import/export 语法、不动态 import、不用 eval。
const client = read('scripts/client.js')
check(!/^\s*import\s/m.test(client), 'client.js 是普通脚本（顶层无 import）')
check(!/\bimport\s*\(/.test(client), 'client.js 不含动态 import()')
check(!/\bexport\s+(default|const|function|class|\{)/.test(client), 'client.js 不含 ESM export')

// 3) 模块形态：必须走 __ModuleLoader__.load({ id, factory })，且只返回 inject + apply。
check(/__ModuleLoader__/.test(client), 'client.js 通过 __ModuleLoader__ 注册')
const pluginBlock = client.match(/var plugin = \{[\s\S]{0,600}?\n  \};/)
check(Boolean(pluginBlock), '找到插件对象定义')
if (pluginBlock) {
  const keys = [...pluginBlock[0].matchAll(/^\s{2,4}([A-Za-z_$][\w$]*)\s*[:(]/gm)].map((m) => m[1])
  const extra = keys.filter((key) => key !== 'inject' && key !== 'apply')
  check(extra.length === 0, '插件对象只有 inject / apply', extra.length ? `多余导出: ${extra.join(', ')}` : keys.join(', '))
}

// 4) React 必须来自宿主的模块表（factory 参数 require），不能在顶层直接 import。
// 产物里 factory 可能是内联字面量，也可能是先赋给变量再复用（双 id 注册就是后者），两种都算合格。
check(/factory[:\s=]*\(?\s*require2?\s*\)?\s*=>/.test(client), 'factory 接收宿主 require')
check(/require2?\("react"\)/.test(client), 'React 通过 require("react") 从模块表取')

// 5) 服务注入：apply 里只可访问 inject 声明的服务名。
const injectNames = (read('src/client/index.ts').match(/export const inject = \[([^\]]*)\]/) || [])[1] || ''
const declared = [...injectNames.matchAll(/'([^']+)'/g)].map((m) => m[1])
check(declared.length > 0, '源码声明了 inject 列表', declared.join(', '))
const applyBody = (read('src/client/index.ts').match(/export function apply\(ctx: any\): void \{[\s\S]*?\n\}\n/) || [''])[0]
const accessed = new Set()
for (const m of applyBody.matchAll(/\bctx\.([A-Za-z_$][\w$]*)/g)) accessed.add(m[1])
if (/\bctx\.get\(/.test(applyBody)) accessed.add('get')
const undeclared = [...accessed].filter(
  (name) => !declared.includes(name) && !['effect', 'get', 'logger', 'emit', 'on', 'getOwn', 'isolate', 'plugin'].includes(name),
)
check(undeclared.length === 0, 'apply 只访问已 inject 的服务', undeclared.length ? `未声明却被使用: ${undeclared.join(', ')}` : [...accessed].join(', '))

// 6) 侧栏槽位：只允许官方存在的 sidebar.panellist，且 id 与 main key 一致。
check(!/app-frame\.sidebar\.top/.test(client), '未使用已废弃槽位 app-frame.sidebar.top')
check(/sidebar\.panellist/.test(client), '注册侧栏槽位 sidebar.panellist')
// 官方签名是 inject(key, callback)：key 是单个槽位名字符串。传数组会静默等待一个不存在的槽位，
// 表现为“日志里模块激活了、侧栏却没有入口”（v7 的真实故障）。
check(!/\.inject\(\s*\[/.test(client), 'slots.inject 第一个参数是字符串而非数组')
check(/\.inject\(\s*(list|"[^"]+"|'[^']+')/.test(client), 'slots.inject 传的是槽位名')
const ids = [...client.matchAll(/id:\s*PANEL_ID/g)].length
const key = [...client.matchAll(/key:\s*PANEL_ID/g)].length
check(ids >= 1 && key >= 1, '侧栏 entry 的 id 与 main 面板 key 同源（PANEL_ID）', `id:${ids} key:${key}`)

// 7) 构建产物顶层不能提前解析 React：真正取 React 的代码必须在 factory 内。
const factoryIdx = Math.max(client.indexOf('factory: (require'), client.indexOf('factory = (require'))
const reactIdx = client.indexOf('require2("react")')
check(factoryIdx > 0 && reactIdx > factoryIdx, 'React 解析发生在 factory 内部（materialize 时）', '顶层解析会让整个 bundle 在宿主初始化阶段抛错')

console.log(failed === 0 ? 'client-compat: 全部通过' : `client-compat: ${failed} 项失败`)
process.exitCode = failed === 0 ? 0 : 1
