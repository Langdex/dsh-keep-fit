import { nowIso } from '../shared/time'
import * as path from 'node:path'
import { readFileSync } from 'node:fs'
import { createIconReader, connectionRejection, isTrustedLocalRequest, parseJsonBody, readBody, sendJson } from './http'
import { createRoutes } from './routes'
import { DATA_FILE, createCapabilities, resourcesDirOf, resolveDataDir, windowsPath } from './storage'
import { REVEAL_PS1_NAME, moduleDir } from './reveal'
import { fallbackMeta, readPluginMeta } from './update'

/**
 * dsh-keep-fit · 健身打卡（Host 半）
 *
 * 只做三件事：
 *   1. 把打卡数据（计划 / 模板 / 记录）落到 $DSH_HOME/dsh-keep-fit/dsh-keep-fit.json；
 *   2. 在 Web 载体上挂一个插件独占的同源路由 /dsh-keep-fit-api/*，面板直接 fetch；
 *   3. 路由自带两道门禁：
 *      - 本机同源：Host 必须是回环地址，带 Origin 时必须与 Host 一致（挡 DNS rebinding）；
 *      - 连接层准入：浏览器发起的请求再走一遍 DSH 的 ctx.connection.requestRejection
 *        （Host/Origin 检查 + 浏览器令牌）。老版本 DSH 没有 connection 服务时自动跳过，
 *        只留本机同源门禁，所以 engines.dsh 仍可标 >=0.2.0。
 *
 * 本机 CLI（curl、tools/ 下的自检脚本）不带 Origin / Sec-Fetch-*，不走连接层，
 * 否则这些调试通道会因为没有浏览器令牌而全部 401。
 *
 * 本文件只负责“把零件接起来”：路由表在 routes.ts，数据读写与队列在 storage.ts，
 * 统计与 Markdown 在 stats.ts / markdown.ts，资源管理器在 reveal.ts。
 */

export const name = 'dsh-keep-fit'
export const inject = ['webServer']

const ROUTE_SEGMENT = '/dsh-keep-fit-api'

type Reply =
  | { kind: 'raw'; status: number; headers: Record<string, string>; body: Buffer }
  | { kind: 'json'; status: number; payload: unknown }

export function apply(ctx: any): void {
  const dataDir = resolveDataDir()
  // 全插件只认反斜杠形态的路径（写盘、比较、交给资源管理器都是这一份）。
  const dataFile = windowsPath(path.join(dataDir, DATA_FILE))
  const here = moduleDir(import.meta.url)
  // 资源管理器打开脚本与 index.js 同目录（build.mjs 会把它一起拷进 output）。
  const revealScript = path.join(here, REVEAL_PS1_NAME)
  const resourcesDir = resourcesDirOf(here)
  const getIcon = createIconReader(resourcesDir)

  const store = createCapabilities({ dataFile })
  // package.json 就在 index.js 旁边（scripts/ 下），运行时读一遍即可；
  // 读坏了也不能让插件起不来，退回内置的兜底值。
  let meta = fallbackMeta()
  try {
    meta = readPluginMeta(readFileSync(path.join(here, 'package.json'), 'utf8'))
  } catch {
    /* 默认值兜底 */
  }
  const routes = createRoutes({ store, dataDir, dataFile, revealScript, meta })

  async function handle(rest: string, method: string, body: string, query: Record<string, string>): Promise<Reply> {
    if (rest === 'icon.svg' && method === 'GET') {
      const svg = await getIcon.read()
      return {
        kind: 'raw',
        status: 200,
        headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'max-age=3600' },
        body: svg ?? Buffer.alloc(0),
      }
    }
    const handler = routes[rest]
    if (typeof handler !== 'function') {
      return { kind: 'json', status: 404, payload: { ok: false, error: 'not-found', detail: rest } }
    }
    const payload = method === 'GET' || method === 'HEAD' ? {} : parseJsonBody(body)
    const value = (await handler(payload, query)) as { markdown?: string } | undefined
    // format=md 时直接把 Markdown 当纯文本返回，便于 curl / 浏览器打开看报告。
    if (query?.format === 'md' && typeof value?.markdown === 'string') {
      return {
        kind: 'raw',
        status: 200,
        headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'no-store' },
        body: Buffer.from(value.markdown, 'utf8'),
      }
    }
    return { kind: 'json', status: 200, payload: value }
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: ROUTE_SEGMENT,
        handler: async (req: any, res: any) => {
          try {
            const trust = isTrustedLocalRequest(req)
            if (!trust.ok) {
              sendJson(res, 401, { ok: false, error: 'forbidden-origin', detail: trust.reason })
              return
            }
            // 浏览器页面发来的请求，再交给 DSH 连接层验一次凭据；
            // connection 服务不存在（老版本 DSH）时这一步自动跳过。
            const connection = typeof ctx.get === 'function' ? ctx.get('connection') : undefined
            const rejected = connectionRejection(connection, (req.headers ?? {}) as Record<string, unknown>)
            if (rejected) {
              sendJson(res, rejected, { ok: false, error: 'forbidden-connection' })
              return
            }
            const url = new URL(req.url ?? '/', 'http://localhost')
            const rest = decodeURIComponent(url.pathname.slice(ROUTE_SEGMENT.length + 1))
            const method = req.method ?? 'GET'
            const readsBody = method === 'POST' || method === 'PUT' || method === 'PATCH'
            const body = readsBody ? await readBody(req) : ''
            const reply = await handle(rest, method, body, Object.fromEntries(url.searchParams))
            if (reply.kind === 'raw') {
              res.writeHead(reply.status, { ...reply.headers, 'content-length': reply.body.byteLength })
              res.end(reply.body)
              return
            }
            sendJson(res, reply.status, reply.payload)
          } catch (error: any) {
            const status = typeof error?.status === 'number' ? error.status : 500
            if (status === 500) ctx.logger?.warn?.(`[dsh-keep-fit] route failed: ${error instanceof Error ? error.message : String(error)}`)
            if (!res.writableEnded) {
              sendJson(res, status, {
                ok: false,
                error: status === 500 ? 'internal-error' : 'bad-request',
                detail: error instanceof Error ? error.message : String(error),
              })
            }
          }
        },
      }),
    `dsh-keep-fit: ${ROUTE_SEGMENT} api route`,
  )

  // HMR 探针：每次这个模块被（重新）加载都会打一行，用来确认 Host 侧到底有没有拿到新代码。
  ctx.logger?.info?.(`[dsh-keep-fit] 数据文件：${dataFile} · 加载于 ${nowIso()}`)
}
