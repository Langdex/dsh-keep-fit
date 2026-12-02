
export function resolveApiPath(baseURI?: string): string {
  const hint = baseURI ?? (typeof document !== 'undefined' ? document.baseURI : '')
  try {
    const base = new URL(String(hint))
    if (base.protocol !== 'http:' && base.protocol !== 'https:') return '/dsh-keep-fit-api'
    return base.pathname.replace(/\/+$/, '') + '/dsh-keep-fit-api'
  } catch {
    return '/dsh-keep-fit-api'
  }
}

export const API_PATH = resolveApiPath()

/** 带 status 的错误，方便界面区分“没权限/找不到/服务出错”。 */
export class ApiError extends Error {
  status?: number
  payload: unknown

  constructor(message: string, status?: number, payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function fetchJson<T = any>(path: string, body?: unknown): Promise<T> {
  const options: RequestInit =
    body === undefined
      ? { method: 'GET', cache: 'no-store' }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }
  const response = await fetch(`${API_PATH}/${path}`, options)
  const payload: any = await response.json().catch(() => null)
  if (!response.ok || !payload || payload.ok === false) {
    throw new ApiError((payload && (payload.detail || payload.error)) || `${path}: HTTP ${response.status}`, response.status, payload)
  }
  return payload as T
}

/** 触发浏览器下载一段文本（Markdown 报告）。 */
export function downloadText(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
