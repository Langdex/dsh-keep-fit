/**
 * 宿主模块表里的 React：模块级函数委托，不创建任何函数式代理。
 *
 * 平台上 createElement / hooks 都是“过渡元素”（transitional element），
 * 解构或包一层就会触发 “Invalid hook call”，所以这里导出的是模块级函数：
 * 调用时才去取宿主 React（由 factory 在 materialize 时绑定）。
 */
import { getReact } from './react-host'

/** 取宿主 React；没绑定时给一条能定位的报错。 */
export function host(): any {
  const react = getReact()
  if (!react) throw new Error('[dsh-keep-fit] 宿主 React 还未绑定（factory 未执行或模块表未提供 react）')
  return react
}

export const Fragment = 'Fragment'

export function createElement(...args: any[]): any {
  return host().createElement(...args)
}

export function cloneElement(...args: any[]): any {
  return host().cloneElement(...args)
}

export function isValidElement(...args: any[]): any {
  return host().isValidElement(...args)
}

export function createContext(...args: any[]): any {
  return host().createContext(...args)
}

export function memo(...args: any[]): any {
  return host().memo(...args)
}

export function forwardRef(...args: any[]): any {
  return host().forwardRef(...args)
}

export function useCallback(...args: any[]): any {
  return host().useCallback(...args)
}

export function useContext(...args: any[]): any {
  return host().useContext(...args)
}

export function useDebugValue(...args: any[]): any {
  return host().useDebugValue(...args)
}

export function useEffect(...args: any[]): any {
  return host().useEffect(...args)
}

export function useId(...args: any[]): any {
  return host().useId(...args)
}

export function useLayoutEffect(...args: any[]): any {
  return host().useLayoutEffect(...args)
}

export function useMemo(...args: any[]): any {
  return host().useMemo(...args)
}

export function useReducer(...args: any[]): any {
  return host().useReducer(...args)
}

export function useRef(...args: any[]): any {
  return host().useRef(...args)
}

export function useState(...args: any[]): any {
  return host().useState(...args)
}

export function useSyncExternalStore(...args: any[]): any {
  return host().useSyncExternalStore(...args)
}

export function useTransition(...args: any[]): any {
  return host().useTransition(...args)
}

/** 兼容 `import React from 'react'` 的默认导出字形。 */
const React = {
  Fragment,
  createElement,
  cloneElement,
  isValidElement,
  createContext,
  memo,
  forwardRef,
  useCallback,
  useContext,
  useDebugValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  version: 'host-delegate',
}

export default React
