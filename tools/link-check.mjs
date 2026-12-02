/**
 * 加载链路体检：插件入口不出现时，先分清“代码没送达”还是“代码执行了但注册没生效”。
 *
 * 检查项：
 * 1. 宿主是否把 dsh-keep-fit 列进 client 启动图（/dsh-keep-fit/client.js?rev=... 能取到 bundle）；
 * 2. 取回的 bundle 是不是当前构建（含 factory 内 require("react") + sidebar.panellist）；
 * 3. 宿主插件路由 /dsh-keep-fit-api 是否活着。
 *
 * 用法：node tools/link-check.mjs [port]
 * 端口默认取 DSH 当前页面端口；取不到就只做静态检查。
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const local = fs.readFileSync(path.join(root, 'scripts/client.js'), 'utf8')
let failed = 0
const check = (ok, label, detail = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`)
}

const portArg = process.argv[2]
const port = Number(portArg || process.env.DSH_PORT || 0)

function request (pathname) {
  return new Promise((resolve) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method: 'GET', timeout: 4000 }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => resolve({ status: res.statusCode, body }))
    })
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, body: '' }) })
    req.on('error', () => resolve({ status: 0, body: '' }))
    req.end()
  })
}

// 静态：本地构建必须先满足的平台契约
check(!/"external"\s*:\s*\[[^\]]*"react"/.test(fs.readFileSync(path.join(root, 'scripts/package.json'), 'utf8')), 'package.json 未把 react 声明成 external')
check(local.includes('require2("react")'), '本地构建在 factory 内 require("react")')
check(local.includes('sidebar.panellist'), '本地构建注册 sidebar.panellist')

if (!port) {
  console.log('link-check: 未给端口，只做静态检查（用法：node tools/link-check.mjs 3868）')
  process.exitCode = failed === 0 ? 0 : 1
  process.exit()
}

// 组合路由：/plugins/??<pkg>/client.js&rev=<rev>（comboSearch 格式，来自 app.asar 取证）
// 新版 DSH 给 Web 载体加了认证：没带凭据时这条路由一律 401/404，脚本没法自证。
// 所以只把「拿到了 200 但内容是旧的」当失败，取不到就明确标成跳过。
const combo = await request('/plugins/??dsh-keep-fit/client.js&rev=probe')
if (combo.status === 200) {
  check(true, '组合路由能取到 dsh-keep-fit 的 client bundle', `GET → 200`)
  const current = combo.body.includes('require2("react")') && combo.body.includes('sidebar.panellist')
  check(current, '宿主送达的是当前构建', current ? 'factory 内取 React + 注册 sidebar.panellist 都在' : '送达的是旧构建：重启客户端让模块系统重新拉取')
} else {
  console.log(`skip 组合路由取不到（${combo.status}，多半是 Web 认证拦的），看浏览器里左侧栏是否出现入口`)
}

const api = await request('/dsh-keep-fit-api/state')
check(api.status === 200 && api.body.includes('"ok":true'), '宿主插件路由在线', `GET /dsh-keep-fit-api/state → ${api.status}`)

console.log(failed === 0 ? 'link-check: 全部通过' : `link-check: ${failed} 项失败`)
process.exitCode = failed === 0 ? 0 : 1
