/**
 * 构建脚本：把 src/ 下的 TypeScript 打成插件真正加载的 JS。
 *
 * 产物形态（从 app.asar 取证过的宿主契约，不能随便改）：
 * - scripts/client.js —— IIFE，普通脚本。执行时只注册工厂：
 *   window.__ModuleLoader__.load({ id, factory })。React **必须**在 factory 真正
 *   执行（materialize）时通过 require('react') 从宿主模块表取——脚本执行阶段
 *   模块表还不完整，任何提前解析 React 的写法都会让整个 bundle 抛错，
 *   结果就是“日志说激活了、侧栏却没有入口”。
 * - scripts/index.js —— ESM，Node 直接 import（Cordis 入口），node: 内置模块 external。
 * - raise-ps.ps1 等静态文件直接拷贝。
 *
 * 用法：
 *   node build.mjs   构建到 scripts/（插件运行时就读这里）
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'

const root = import.meta.dirname
const scriptsDir = path.join(root, 'scripts')

/** 运行时真正需要的文件白名单：多一个不拷，少一个插件就坏。 */
const STATIC_FILES = ['raise-ps.ps1', 'icon.svg']

/** 当前包名：宿主的模块表按包名建行，注册 id 必须与它一致。 */
function packageName() {
  try {
    return JSON.parse(fs.readFileSync(path.join(scriptsDir, 'package.json'), 'utf8')).name || 'dsh-keep-fit'
  } catch {
    return 'dsh-keep-fit'
  }
}

/** 把占位符换成真实包名——package.json 改了名字，注册 id 自动跟着变。 */
function clientEntry() {
  return CLIENT_ENTRY.split('__MODULE_ID__').join(packageName())
}

/** 客户端入口垫片：只注册工厂，真正的 React 解析推迟到 factory 执行时。 */
const CLIENT_ENTRY = `
import { apply, inject, installReact } from './client/index'
import { PANEL_ID } from '@shared/exercises'

// 宿主按「包名」给每个插件建立模块行（boot manifest 里的 row.id），
// 所以 __ModuleLoader__.load 的 id 必须等于 package.json 的 name，面板 id 另算。
const MODULE_ID = '__MODULE_ID__'

const bridge = typeof window !== 'undefined' ? window : globalThis

// 自检/预览环境里 React 放在 window.__keepFitReact 上
const previewReact = () => {
  try {
    return bridge.__keepFitReact || (typeof globalThis !== 'undefined' ? globalThis.__keepFitReact : null)
  } catch (error) {
    return null
  }
}

// 只导出两样：inject 是数据，apply 是入口。
// 其它活函数（PanelView / store / fetchJson…）一旦被导出，平台会当成 service 校验，
// 结果是 "1 entry did not activate" + "import failed" —— 入口随之消失。
const plugin = {
  inject,
  apply: (ctx) => apply(ctx),
}

const loader = bridge.__ModuleLoader__
if (loader && typeof loader.load === 'function') {
  // 同一个 factory 额外挂一份到面板 id 上：宿主的模块行 id 万一还是旧的
  // （比如 profile 里 bundles 的名字没跟着改），入口也不会凭空消失。
  // 两个 id 只会有其中一个真正被 materialize，多注册的那份不会被调用。
  const register = (id) => loader.load({ id, factory })
  const factory = (require) => {
    let react = null
    try {
      react = require('react')
    } catch (error) {
      console.warn('[dsh-keep-fit] react not in module table, falling back to preview copy:', error && error.message)
    }
    if (!react || !react.createElement) react = previewReact()
    if (!react || !react.createElement) throw new Error('[dsh-keep-fit] cannot resolve react from the client module table')
    const shared = react.default || react
    installReact(shared)
    return plugin
  }
  register(MODULE_ID)
  if (PANEL_ID !== MODULE_ID) register(PANEL_ID)
} else {
  bridge.__keepFitPlugin = plugin
}
`

async function main() {
  const start = Date.now()
  const clientResult = await build({
    stdin: { contents: clientEntry(), resolveDir: path.join(root, 'src'), sourcefile: 'client-entry.ts', loader: 'ts' },
    alias: { react: path.join(root, 'src/client/react-shim.ts') },
    bundle: true,
    format: 'iife',
    target: ['chrome100', 'edge100', 'firefox100', 'safari15'],
    platform: 'browser',
    jsx: 'automatic',
    jsxImportSource: 'react',
    minify: false,
    sourcemap: false,
    legalComments: 'none',
    write: false,
    logLevel: 'warning',
  })

  const hostResult = await build({
    entryPoints: [path.join(root, 'src/host/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    packages: 'external',
    minify: false,
    legalComments: 'none',
    write: false,
    logLevel: 'warning',
  })

  fs.mkdirSync(scriptsDir, { recursive: true })
  // 产物统一 CRLF：仓库里的 scripts/*.js 一直是 CRLF，esbuild 输出是 LF，
  // 不做这层归一化的话每次构建都会产生几千行「只差换行符」的假 diff。
  const write = (file, content) => {
    const text = content.includes('\r\n') ? content : content.replace(/\n/g, '\r\n')
    fs.writeFileSync(file, text, 'utf8')
    return text.length
  }
  const clientSize = write(path.join(scriptsDir, 'client.js'), clientResult.outputFiles[0].text)
  const hostSize = write(path.join(scriptsDir, 'index.js'), hostResult.outputFiles[0].text)

  const copied = []
  for (const name of STATIC_FILES) {
    const from = path.join(root, 'src', name)
    const to = path.join(scriptsDir, name)
    if (!fs.existsSync(from)) continue
    fs.copyFileSync(from, to)
    copied.push(name)
  }

  console.log(`build: client.js ${(clientSize / 1024).toFixed(1)}KB, index.js ${(hostSize / 1024).toFixed(1)}KB, static: ${copied.join(', ') || '-'} (${Date.now() - start}ms)`)

}

main().catch((error) => {
  console.error('build failed:', error)
  process.exitCode = 1
})
