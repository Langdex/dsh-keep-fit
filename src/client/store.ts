/**
 * 前端数据仓：全局唯一实例，面板/侧栏图标都订阅它。
 *
 * 三条硬规矩（都是踩过坑留下的）：
 * 1. 快照必须是稳定引用——每次 snapshot() 都返回同一个对象壳，
 *    否则 useSyncExternalStore 认为“每次都变了”会无限重渲染（React #185）。
 * 2. 只有直接 import 本模块的代码才能调 request()/mutate()；
 *    视图组件要调就 useStore() 拿到的 store 上的同名方法。
 * 3. 写操作之后统一 refresh()，让统计、历史跟着一起变。
 */

import type { KeepFitData, ActionResult, Plan, Template } from '@shared/types'
import { normalizeData, normalizeItems, normalizePlan, normalizeTemplate, normalizeExercises, normalizeClientState, emptyData } from '@shared/normalize'
import { fetchJson as request } from './api'
import { effectiveLocale, setLocale } from './i18n'

export interface StoreView {
  data: KeepFitData
  loading: boolean
  loaded: boolean
  error: string
}

export type MutateOptions = { refreshAfter?: boolean }

export interface StoreMethods {
  request: typeof request
  fetchJson: typeof request
  refresh: () => Promise<StoreView>
  mutate: (path: string, body?: unknown, okText?: string, options?: MutateOptions) => Promise<ActionResult>
}

export type KeepFitStore = StoreMethods & {
  snapshot: () => StoreView
  subscribe: (listener: () => void) => () => void
}

export function createStore(): KeepFitStore {
  let cache: StoreView = { data: emptyData(), loading: false, loaded: false, error: '' }
  let inflight = false
  const listeners = new Set<() => void>()

  const emit = (): void => {
    for (const listener of [...listeners]) {
      try {
        listener()
      } catch (error) {
        console.error('[dsh-keep-fit] store listener failed:', error)
      }
    }
  }

  const setState = (patch: Partial<StoreView>): void => {
    cache = { ...cache, ...patch }
    emit()
  }

  const snapshot = (): StoreView => cache

  const refresh = async (): Promise<StoreView> => {
    if (inflight) return cache
    inflight = true
    setState({ loading: true })
    try {
      const body = await request<{ data?: any; exercises?: any[] }>('state')
      if (typeof window !== 'undefined') (window as any).__keepFitTrace = body
      const raw = (body && body.data) || {}
      const data = normalizeData({ ...emptyData(), ...raw, exercises: body.exercises || raw.exercises })
      // 先定语言再 setState：这一次 emit 触发的重渲染就该用上新语言，否则要等下一次刷新。
      setLocale(effectiveLocale(data.settings && data.settings.locale))
      setState({ data, loading: false, loaded: true, error: '' })
    } catch (error) {
      setState({ loading: false, error: (error as Error).message || String(error) })
    } finally {
      inflight = false
    }
    return cache
  }

  const mutate = async (path: string, body: unknown = {}, okText = '已保存', options: MutateOptions = {}): Promise<ActionResult> => {
    setState({ error: '' })
    try {
      await request(path, body)
      if (options.refreshAfter !== false) await refresh()
      return { ok: true, message: okText }
    } catch (error) {
      const message = (error as Error).message || String(error)
      setState({ error: message })
      return { ok: false, message }
    }
  }

  return {
    request,
    fetchJson: request,
    refresh,
    mutate,
    snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/** 全局单例：模块里所有地方共享同一份数据与订阅者。 */
export const store = createStore()

export const refresh = (): Promise<StoreView> => store.refresh()
export const mutate: StoreMethods['mutate'] = (path, body, okText, options) => store.mutate(path, body, okText, options)
/** 只读接口。视图组件需要 request 时用这个别名，不要直接引用 request。 */
export const fetchJson = store.fetchJson

/**
 * 视图层要用的归一函数统一从这里再导出一次，避免每个视图各自算 import 路径。
 * 列表级的 plans/templates 没有单独函数：shared 只提供单条的 normalizePlan/normalizeTemplate，
 * 需要整表时用 normalizeData 或 map 一下。
 */
export { normalizeData, normalizeItems, normalizeExercises, normalizeClientState, emptyData }
export { normalizePlan, normalizeTemplate }

/** 整表归一（视图里重建 drafts 时用得到）。 */
export const normalizePlans = (list: unknown): Plan[] => (Array.isArray(list) ? list.map((item) => normalizePlan(item, { client: true })) : [])
export const normalizeTemplates = (list: unknown): Template[] => (Array.isArray(list) ? list.map((item) => normalizeTemplate(item, { client: true })) : [])

if (typeof window !== 'undefined') {
  const globalWindow = window as any
  globalWindow.__keepFitStore = store
  globalWindow.__keepFitRefresh = () => store.refresh()
  globalWindow.__keepFitDebug = () => store.snapshot()
}
