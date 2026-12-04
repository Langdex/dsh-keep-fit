/**
 * 路由门禁自检：本机同源检查 + DSH 连接层准入。
 *
 * 背景：`/dsh-keep-fit-api` 是插件自己在 webServer 上挂的专用路由，DSH 不会替它验凭据。
 * 我们做两道门禁：
 *   1. isTrustedLocalRequest：Host 必须是回环地址，Origin 必须与 Host 一致（挡 DNS rebinding）；
 *   2. connectionRejection：浏览器发起的请求再交给 DSH 的 ctx.connection.requestRejection
 *      （Host/Origin 检查 + 浏览器令牌）。本机 CLI 不带 Origin / Sec-Fetch-*，跳过这一道，
 *      否则 curl 与 tools/ 下的自检会因为没有浏览器令牌而全部 401。
 *
 * 这里用 esbuild 把 src/host/http.ts 打成临时模块，直接喂假请求头验证这三件事，
 * 不启动 HTTP 服务、不碰真实数据文件。
 */
import { buildSync } from 'esbuild'
import { readFileSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const tmpDir = join(root, '.tmp-gate')
const bundle = join(tmpDir, 'http.mjs')

mkdirSync(tmpDir, { recursive: true })
buildSync({
  entryPoints: [join(root, 'src/host/http.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: bundle,
  logLevel: 'silent',
})

const mod = await import(pathToFileURL(bundle).href + '?t=' + Date.now())
const { connectionRejection, isBrowserRequest, isTrustedLocalRequest } = mod

const checks = []
const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: detail || '' })

/** 假请求：isTrustedLocalRequest 只读 headers。 */
const request = (headers) => ({ headers })

// ---------- 1. 浏览器请求与 CLI 请求的区分 ----------
check('curl 请求不算浏览器请求', isBrowserRequest({ host: '127.0.0.1:7378' }) === false, '没有 Origin / Sec-Fetch-*')
check('带 Origin 算浏览器请求', isBrowserRequest({ origin: 'http://127.0.0.1:7378' }) === true)
check('带 Sec-Fetch-Site 算浏览器请求', isBrowserRequest({ 'sec-fetch-site': 'same-origin' }) === true)

// ---------- 2. 连接层准入 ----------
const allowed = { calls: 0, requestRejection() { this.calls += 1 } }
check(
  'CLI 请求不查连接层',
  connectionRejection(allowed, { host: '127.0.0.1:7378' }) === undefined && allowed.calls === 0,
  `调用 ${allowed.calls} 次`,
)

const permissive = { calls: 0, requestRejection() { this.calls += 1; return undefined } }
check(
  '浏览器请求放行时通过',
  connectionRejection(permissive, { origin: 'http://127.0.0.1:7378', 'sec-fetch-site': 'same-origin' }) === undefined &&
    permissive.calls === 1,
  `调用 ${permissive.calls} 次`,
)

const deny403 = { requestRejection: () => 403 }
check('连接层拒绝时透传状态码', connectionRejection(deny403, { origin: 'http://127.0.0.1:7378' }) === 403, '403')

const deny401 = { requestRejection: () => 401 }
check('连接层要凭据时回 401', connectionRejection(deny401, { 'sec-fetch-site': 'cross-site' }) === 401, '401')

const broken = { requestRejection() { throw new Error('boom') } }
check(
  '连接层抛异常时按拒绝处理',
  connectionRejection(broken, { origin: 'http://127.0.0.1:7378' }) === 401,
  '失败关闭（fail closed）',
)

check(
  '没有 connection 服务时回退到本机门禁',
  connectionRejection(undefined, { origin: 'http://127.0.0.1:7378' }) === undefined,
  '老版本 DSH 只靠同源检查',
)

// ---------- 3. 本机同源门禁 ----------
const trust = (headers) => isTrustedLocalRequest(request(headers))
check('回环 Host 放行', trust({ host: '127.0.0.1:7378' }).ok === true)
check('localhost 放行', trust({ host: 'localhost:7378' }).ok === true)
check('IPv6 回环放行', trust({ host: '[::1]:7378' }).ok === true)
check('Origin 与 Host 一致时放行', trust({ host: '127.0.0.1:7378', origin: 'http://127.0.0.1:7378' }).ok === true)
check('Host 不是回环地址时拒绝', trust({ host: 'evil.example:7378' }).ok === false, trust({ host: 'evil.example:7378' }).reason)
check(
  'Origin 与 Host 不一致时拒绝',
  trust({ host: '127.0.0.1:7378', origin: 'http://evil.example' }).ok === false,
  trust({ host: '127.0.0.1:7378', origin: 'http://evil.example' }).reason,
)
check('cross-site 的浏览器请求被拒绝', trust({ host: '127.0.0.1:7378', 'sec-fetch-site': 'cross-site' }).ok === false)

// ---------- 4. 接线自检：index.ts 真的用了这两道门禁 ----------
const source = readFileSync(join(root, 'src/host/index.ts'), 'utf8')
check('路由里调用了连接层准入', source.includes('connectionRejection('))
check('同源检查读的是 .ok 布尔值', source.includes('isTrustedLocalRequest(req)') && source.includes('trust.ok'))
check(
  '没有把返回对象当布尔值用',
  source.includes('if (!isTrustedLocalRequest(') === false,
  'isTrustedLocalRequest 返回 { ok, reason }，对象恒真',
)
check('拒绝时返回 forbidden-connection', source.includes("'forbidden-connection'"))

rmSync(tmpDir, { recursive: true, force: true })

let failed = 0
for (const item of checks) {
  console.log(`${item.ok ? 'ok  ' : 'FAIL'} ${item.name}${item.detail ? ' — ' + item.detail : ''}`)
  if (!item.ok) failed += 1
}
console.log('')
console.log(`${checks.length - failed}/${checks.length} 项通过`)
if (failed) process.exit(1)
