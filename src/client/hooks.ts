/**
 * 各视图共用的 hooks。
 *
 * 为什么不写 `const { useState } = React`：
 * 解构出来的 hook 丢失了 React 的“当前渲染”绑定，会报 Invalid hook call。
 * 所以下面每个 hook 都在函数体里再调一次 React.useXxx(...)。
 */
import React from 'react'
import { store, type KeepFitStore, type StoreView } from './store'

type AnyHook = (...args: any[]) => any

const hasHook = (hook: unknown): hook is AnyHook => typeof hook === 'function'

export function useHook(name: keyof typeof React, fallback?: (...args: any[]) => any): any {
  const hook = (React as any)[name]
  if (hasHook(hook)) return hook
  return fallback
}

export function useStateSafe<T>(initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void] {
  const hook = useHook('useState')
  if (hook) return hook(initial)
  let value = typeof initial === 'function' ? (initial as () => T)() : initial
  return [
    value,
    (next: T | ((prev: T) => T)) => {
      value = typeof next === 'function' ? (next as (prev: T) => T)(value) : next
    },
  ]
}

export function useEffectSafe(effect: () => void | (() => void), deps?: unknown[]): void {
  const hook = useHook('useEffect')
  if (hook) hook(effect, deps)
}

export function useMemoSafe<T>(factory: () => T, deps: unknown[]): T {
  const hook = useHook('useMemo')
  if (hook) return hook(factory, deps)
  return factory()
}

export function useRefSafe<T>(initial: T): { current: T } {
  const hook = useHook('useRef')
  if (hook) return hook(initial)
  return { current: initial }
}

/** 提示条自动消失的时长：检查更新、打开文件、清空历史都用同一个数。 */
export const NOTICE_MS = 5000

/**
 * 一次性提示：设值后 `NOTICE_MS` 毫秒自动清空。
 *
 * 之前每个组件自己 `useState` + `useEffect`，弹出来的话得手动点关闭；
 * 现在统一走这里——计时器放 ref 里，重渲染不会把倒计时重置。
 */
export function useAutoNotice<T>(): [T | null, (next: T | null) => void] {
  const [value, setValue] = useStateSafe<T | null>(null)
  const timer = useRefSafe<ReturnType<typeof setTimeout> | null>(null)

  const clear = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  useEffectSafe(() => () => clear(), [])

  const show = (next: T | null): void => {
    clear()
    setValue(next)
    if (next === null) return
    timer.current = setTimeout(() => {
      timer.current = null
      setValue(null)
    }, NOTICE_MS)
  }

  return [value, show]
}

/** 订阅全局数据仓；没有 useSyncExternalStore 时退化成 refresh + 订阅。 */
export function useStore(): KeepFitStore & StoreView {
  const useSync = useHook('useSyncExternalStore')
  if (useSync) useSync(store.subscribe, store.snapshot, store.snapshot)
  else {
    const [, force] = useStateSafe(0)
    useEffectSafe(() => {
      const off = store.subscribe(() => force((n: number) => n + 1))
      void store.refresh()
      return off
    }, [])
  }
  return { ...store, ...store.snapshot() } as KeepFitStore & StoreView
}
