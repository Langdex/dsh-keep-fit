/**
 * 运行时的最小类型声明（shims）。
 *
 * 为什么需要：项目刻意**不**安装 @types/react / @types/node —— 插件在宿主里运行，
 * React 由宿主运行时提供（见 src/client/react-shim.ts），Node 内置模块由宿主进程提供。
 * 这里只声明我们真正用到的那一小撮 API，够 tsc 做类型检查即可。
 */

declare module 'react' {
  export type ReactNode = any
  export type FC<P = {}> = (props: P) => any
  export type Key = string | number
  export type CSSProperties = Record<string, string | number | undefined>

  export interface ChangeEvent<T = any> {
    target: T & { value: string; checked: boolean }
    currentTarget: T & { value: string; checked: boolean }
  }

  export interface MouseEvent<T = any> {
    currentTarget: T
    target: T
    preventDefault(): void
    stopPropagation(): void
  }

  export interface ReactElement<P = any> {
    type: unknown
    props: P
    key: Key | null
  }

  export const createElement: (type: any, props?: any, ...children: any[]) => ReactElement
  export const useRef: <T = any>(initial: T) => { current: T }
  export const useState: <T>(initial: T | (() => T)) => [T, (next: T | ((prev: T) => T)) => void]
  export const useEffect: (effect: () => void | (() => void), deps?: any[]) => void
  export const useMemo: <T>(factory: () => T, deps: any[]) => T
  export const useCallback: <T extends (...args: any[]) => any>(callback: T, deps: any[]) => T
  export const useSyncExternalStore: <T>(
    subscribe: (listener: () => void) => () => void,
    getSnapshot: () => T,
    getServerSnapshot?: () => T,
  ) => T
  export const Fragment: any

  const React: {
    createElement: typeof createElement
    useRef: typeof useRef
    useState: typeof useState
    useEffect: typeof useEffect
    useMemo: typeof useMemo
    useCallback: typeof useCallback
    useSyncExternalStore: typeof useSyncExternalStore
    Fragment: any
  }
  export default React
}

declare namespace React {
  export type ReactNode = any
  export type FC<P = {}> = (props: P) => any
  export type CSSProperties = Record<string, string | number | undefined>
  export interface ChangeEvent<T = any> {
    target: T & { value: string; checked: boolean }
    currentTarget: T & { value: string; checked: boolean }
  }
  export interface MouseEvent<T = any> {
    currentTarget: T
    target: T
    preventDefault(): void
    stopPropagation(): void
  }
  export interface ReactElement<P = any> {
    type: unknown
    props: P
    key: string | number | null
  }
  export const createElement: (type: any, props?: any, ...children: any[]) => ReactElement
  export const useRef: <T = any>(initial: T) => { current: T }
  export const useState: <T>(initial: T | (() => T)) => [T, (next: T | ((prev: T) => T)) => void]
  export const useEffect: (effect: () => void | (() => void), deps?: any[]) => void
  export const useMemo: <T>(factory: () => T, deps: any[]) => T
  export const Fragment: any
}

declare module 'node:http' {
  export interface IncomingMessage {
    url?: string
    method?: string
    headers: Record<string, string | string[] | undefined>
    on(event: string, listener: (...args: any[]) => void): void
    setTimeout(ms: number, cb: () => void): void
    [key: string]: any
  }

  export interface ServerResponse {
    statusCode: number
    setHeader(name: string, value: string): void
    end(chunk?: any): void
    [key: string]: any
  }
}

declare module 'node:buffer' {
  export const Buffer: unknown
  export type Buffer = any
}

declare module 'node:fs' {
  export const promises: any
  export const readFileSync: any
  export const existsSync: any
  export const copyFileSync: any
}

declare module 'node:path' {
  export const join: (...parts: string[]) => string
  export const dirname: (p: string) => string
  export const basename: (p: string) => string
  export const extname: (p: string) => string
}

declare module 'node:os' {
  export const homedir: () => string
  export const tmpdir: () => string
}

declare module 'node:crypto' {
  export const randomBytes: (size: number) => { toString(encoding: 'hex'): string }
}

declare module 'node:url' {
  export const fileURLToPath: (url: string | URL) => string
}

declare module 'node:child_process' {
  export const spawn: (
    command: string,
    args?: string[],
    options?: any,
  ) => { unref(): void; on(event: string, cb: (...args: any[]) => void): void; [key: string]: any }
  export const execFile: (
    file: string,
    args: string[],
    options: any,
    callback: (error: any, stdout: string, stderr: string) => void,
  ) => any
}

declare const process: {
  env: Record<string, string | undefined>
  pid: number
  platform: string
  argv: string[]
  version: string
  exit(code?: number): never
  on(event: string, cb: (...args: any[]) => void): void
}

declare const Buffer: {
  from(input: any, encoding?: string): any
  concat(list: any[]): any
  byteLength(input: string, encoding?: string): number
  alloc(size: number): any
  [key: string]: any
}
declare type Buffer = any

declare const __dirname: string
declare const __filename: string
