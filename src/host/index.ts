import { nowIso } from '../shared/time'
import * as path from 'node:path'
import { readFileSync } from 'node:fs'
import { createIconReader, isTrustedLocalRequest, parseJsonBody, readBody, sendJson } from './http'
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
 *   3. 路由自带门禁：只接受本机回环地址 + 应用自己的页面（file://、应用 Origin），
 *      其它 Host / Origin 一律 401。
 *
 * 专用路由必须自己验门禁：DSH 用连接层的 requestRejection 保护它自己的路由，
 * 那套凭据只发给 DSH 自己渲染的页面，插件页面拿不到，也不应去借用。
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
            if (!isTrustedLocalRequest(req)) {
              sendJson(res, 401, { ok: false, error: 'forbidden-origin' })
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
