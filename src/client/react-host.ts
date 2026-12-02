/**
 * React 适配层：插件不自带 React，只用宿主模块表里的那一份。
 *
 * 关键时序：factory 只在“模块被 materialize”那一刻执行，宿主此时才把
 * require('react') 交给我们。所以真正的 shim 必须在 buildPlugin / apply 时才
 * 第一次取 React —— 构建产物顶层绝不能碰 React，否则平台初始化阶段就会炸。
 */

/** 宿主模块表里的 React（buildPlugin / apply 里赋一次，之后的渲染都用它）。 */
let hostReact: any = null

/** 绑定宿主 React；允许重复绑定（module table 重建时会换一份新的）。 */
export function bindReact(react: any): any {
  if (react && typeof react.createElement === 'function') hostReact = react
  return hostReact
}

/** 取宿主 React；还没绑定时返回 null（调用点自己决定报错还是降级）。 */
export function getReact(): any {
  return hostReact
}

/** 供自检/预览环境直接塞一份 React（不走模块表）。 */
export function createReactProxy(getImpl: () => any): any {
  const impl = (name: string) => {
    const current = getImpl()
    const fn = current && current[name]
    if (typeof fn !== 'function') throw new Error('[dsh-keep-fit] react api missing: ' + name)
    return fn
  }
  const proxy: any = {
    Fragment: 'Fragment',
    createElement: (...args: any[]) => impl('createElement')(...args),
  }
  for (const name of ['useState', 'useEffect', 'useMemo', 'useRef', 'useCallback', 'useLayoutEffect', 'useSyncExternalStore']) {
    proxy[name] = (...args: any[]) => impl(name)(...args)
  }
  return proxy
}
