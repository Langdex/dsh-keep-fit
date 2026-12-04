import { promises as fsp } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * HTTP 小工具：读 body、回 JSON、同源门禁。
 *
 * 门禁只放行“本机 + 自己家页面”的请求：
 * - Host 头必须是回环地址（防止 DNS rebinding）
 * - 带 Origin 时，Origin 的 host 必须与 Host 一致
 * - 浏览器标记 sec-fetch-site: cross-site 的一律拒绝
 */

export const MAX_BODY_BYTES = 4 * 1024 * 1024

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

export function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', (error) => reject(error))
  })
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(body)
}

/** "127.0.0.1:4498" → "127.0.0.1"；"[::1]:4498" → "[::1]" */
export function originHost(value: string): string {
  const text = String(value || '').trim()
  if (!text) return ''
  if (text.startsWith('[')) {
    const end = text.indexOf(']')
    return end >= 0 ? text.slice(0, end + 1) : text
  }
  const colon = text.lastIndexOf(':')
  return colon > 0 && text.indexOf(':') === colon ? text.slice(0, colon) : text
}

function isLoopback(host: string): boolean {
  const found = originHost(host).toLowerCase()
  return found === '127.0.0.1' || found === 'localhost' || found === '[::1]' || found === '::1'
}

/**
 * 这个请求是不是本机自家页面发来的？
 * 失败原因写进返回值，路由层回 403 时能直接告诉用户。
 */
export function isTrustedLocalRequest(req: IncomingMessage): { ok: boolean; reason: string } {
  const headers = req.headers || {}
  const host = String(headers.host || '')
  if (!isLoopback(host)) return { ok: false, reason: `host ${host || '(empty)'} is not loopback` }
  const site = String(headers['sec-fetch-site'] || '').toLowerCase()
  if (site === 'cross-site') return { ok: false, reason: 'sec-fetch-site: cross-site' }
  const origin = String(headers.origin || '')
  if (origin && origin !== 'null') {
    let originHostname = ''
    try {
      originHostname = new URL(origin).host
    } catch {
      return { ok: false, reason: `bad origin ${origin}` }
    }
    if (originHostname !== host) return { ok: false, reason: `origin ${originHostname} != host ${host}` }
  }
  return { ok: true, reason: '' }
}

/**
 * DSH 连接层（ctx.connection）里我们用到的那一小块。
 *
 * 只声明需要的成员，好让老版本 DSH（没有 connection 服务）也能正常加载。
 */
export interface ConnectionLike {
  requestRejection?: (request: { headers: Record<string, unknown> }) => 401 | 403 | undefined
}

/**
 * 这个请求是不是浏览器页面发起的？
 *
 * 浏览器发的请求都会带 Origin / Sec-Fetch-*，curl、脚本、e2e 自检则没有。
 * 只有浏览器请求才需要再过一次连接层的凭据校验——它认的是 DSH 页面携带的令牌，
 * 本机 CLI 从来不携带，硬套上去会把自己的调试通道也堵死。
 */
export function isBrowserRequest(headers: Record<string, unknown>): boolean {
  return Boolean(headers.origin || headers['sec-fetch-site'] || headers['sec-fetch-mode'] || headers['sec-fetch-dest'])
}

/**
 * 把请求交给 DSH 连接层的准入检查（Host/Origin + 浏览器令牌）。
 *
 * 返回 401/403 表示连接层拒绝；返回 undefined 表示放行。
 * 拿不到 connection 服务时（老版本 DSH 或非 Web 载体）返回 undefined，
 * 此时只剩 isTrustedLocalRequest 的本机同源门禁兜底。
 */
export function connectionRejection(
  connection: ConnectionLike | undefined,
  headers: Record<string, unknown>,
): 401 | 403 | undefined {
  if (!isBrowserRequest(headers)) return undefined
  if (!connection || typeof connection.requestRejection !== 'function') return undefined
  try {
    return connection.requestRejection({ headers }) ?? undefined
  } catch {
    // 连接层自己炸了也不能放行：宁可这个请求失败，也不要绕开鉴权。
    return 401
  }
}

export interface IconReader {
  /** 读插件图标（带缓存）；读不到返回 null，由调用方回 404。 */
  read(): Promise<Buffer | null>
}

export function createIconReader(resourcesDir: string): IconReader {
  let cache: Buffer | null = null
  return {
    async read(): Promise<Buffer | null> {
      if (cache) return cache
      try {
        cache = await fsp.readFile(`${resourcesDir}/icon.svg`)
        return cache
      } catch {
        return null
      }
    },
  }
}

/** 解析 JSON body：空串当 {}，非法 JSON 抛 400（别让错误变成 500）。 */
export function parseJsonBody(text: string): Record<string, any> {
  const raw = String(text || '').trim()
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    throw new HttpError(400, 'request body is not valid JSON')
  }
}

/** 把一个 handler 的异常翻译成 (status, payload)：路由层统一用它兜底。 */
export function errorPayload(error: any): { status: number; payload: { ok: false; error: string; detail: string } } {
  const status = Number(error?.status) || 500
  return {
    status,
    payload: { ok: false, error: status === 500 ? 'internal-error' : (error?.code || 'bad-request'), detail: String(error?.message || error) },
  }
}
