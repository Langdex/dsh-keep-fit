/**
 * 客户端入口：把 React 组件装进宿主的模块表。
 *
 * 宿主只认 __ModuleLoader__.load({ id, factory })，React 必须从 factory 的 require 取，
 * 所以打包形态是“自包含的 factory 包”，这里不做任何顶层副作用之外的注册。
 */
import { bindReact } from './react-host'
import { store, mutate, fetchJson } from './store'
import { downloadText } from './api'
import { PANEL_ID, NS } from '@shared/exercises'
import { HistoryView } from './views/HistoryView'
import { AboutDialog, PluginHeader } from './components/PluginHeader'
import { useStyle } from './styles'
import { PanelView } from './shell'
import { PanelIcon } from './PanelIcon'
import { platformLocale, setLocale, t } from './i18n'

/** 宿主注入的能力（inject 声明的三个）。 */
export const inject = ['slots', 'locale', 'layout'] as const

export interface PanelInfo {
  open: () => void
  active: () => boolean
  /** 兼容早期布局层的取法 */
  isActive: () => boolean
}

export function readPanelInfo(layout: any): PanelInfo {
  const active = Boolean(
    layout &&
      typeof layout.panelInfo === 'object' &&
      layout.panelInfo &&
      typeof layout.panelInfo.getSnapshot === 'function' &&
      layout.panelInfo.getSnapshot().activePanelId === PANEL_ID,
  )
  return {
    // 布局层两种取法都认（isActive 是早期写法，active 是新写法）
    isActive: () => active,
    open: () => {
      if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID)
    },
    active: () => active,
  }
}

// 页面级自检：独立浏览器里把插件跑一遍，把结论挂到 window.__keepFitSelfTest
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !(window as any).__keepFitSelfTest) {
  const run = () => {
    const slots: any = {
      registry: [] as any[],
      inject(list: any, fn: any) {
        (this as any).injected = list
        return fn()
      },
      register(options: any, factory: any) {
        ;(this as any).registry.push({ name: options && options.name, id: options && options.id, key: options && options.key, factory })
        return () => undefined
      },
    }
    const ctx: any = {
      slots,
      effect: (fn: any) => fn(),
      get: () => undefined,
      locale: { register: () => () => undefined, get: () => '' },
    }
    const result: any = { ok: true }
    try {
      apply(ctx)
      result.registry = slots.registry.map((row: any) => row.name + '/' + (row.id || row.key))
      const icon = PanelIcon({ size: 18 })
      result.iconSize = icon && icon.props ? icon.props.width : null
    } catch (error) {
      result.ok = false
      result.error = String(error && (error as Error).stack ? (error as Error).stack : error)
    }
    ;(window as any).__keepFitSelfTest = result
  }
  const later = (window as any).setTimeout || globalThis.setTimeout
  if (typeof later === 'function') later(run, 3000)

  const w = window as any
  const record = (label: string, value: unknown) => {
    w.__keepFitErrors = [...(w.__keepFitErrors || []), { at: Date.now(), label, value: String(value) }].slice(-5)
  }
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('error', (event) => record('error', (event as ErrorEvent).message || event))
    window.addEventListener('unhandledrejection', (event) => record('rejection', (event as PromiseRejectionEvent).reason))
  }
}

/**
 * 把宿主模块表里的 React 绑给渲染层。
 * @param react - factory 的 require('react') 结果
 * @returns 绑定后的 React
 */
export function installReact(react: any): any {
  return bindReact(react)
}

export function apply(ctx: any): void {
  if (typeof window !== 'undefined') (window as any).__keepFitCtx = ctx
  const slots = ctx.slots
  if (!slots || typeof slots.register !== 'function') {
    console.error('[dsh-keep-fit] slots service missing, panel will not mount')
    return
  }

  // 首屏先按平台语言出文案，等 /state 回来后 store 会换成插件自己的设置（设置优先）。
  setLocale(platformLocale())

  ctx.effect(() => {
    useStyle()
    return () => undefined
  }, 'dsh-keep-fit: styles')

  /**
   * 侧栏与面板共用的名字：读插件自己的语言设置（store 刷新时会更新模块级 locale），
   * 中文「健身打卡」/ 英文「Keep Fit」。平台语言的兜底在 locale.register 里。
   */
  const title = (): string => t('健身打卡')

  const tryRegister = (list: string, register: () => void): void => {
    try {
      // 注意：ctx.slots.inject 的第一个参数是**单个槽位名字符串**（官方签名 inject(key, callback)）。
      // 早期 TS 重构里误写成 inject([list], ...)，宿主会当成一个不存在的槽位一直等待，
      // 于是注册永不发生、侧栏入口静默消失（v7 之后就是这个毛病）。
      ctx.effect(() => slots.inject(list, register), `dsh-keep-fit: ${list}`)
    } catch (error) {
      console.warn('[dsh-keep-fit] slot registration failed:', list, error)
    }
  }

  // 侧栏入口：只给图标，文字由官方 PanelRow 按 label() 渲染，保证和“插件/技能/自动化任务”对齐。
  tryRegister('sidebar.panellist', () =>
    slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 55, label: () => title() }, PanelIcon),
  )

  // 主面板
  tryRegister('main', () => {
    const layout = ctx.layout || (typeof ctx.get === 'function' ? ctx.get('layout') : undefined)
    const info = readPanelInfo(layout)
    const Panel = (panelProps: any) =>
      PanelView({ ...panelProps, title, fetchJson, downloadText })
    slots.register({ name: 'main', key: PANEL_ID, label: title(), panelInfo: info }, Panel)
  })

  try {
    if (ctx.locale && typeof ctx.locale.register === 'function') {
      // 平台按当前界面语言取标题；两种语言都登记，跟随平台时才不会回落到 namespace。
      ctx.locale.register(NS, 'zh-CN', { title: '健身打卡' })
      ctx.locale.register(NS, 'en', { title: 'Keep Fit' })
    }
  } catch (error) {
    console.warn('[dsh-keep-fit] locale registration failed:', error)
  }

  if (typeof window !== 'undefined') {
    ;(window as any).__keepFitLastProbe = { injected: [...inject], panel: PANEL_ID }
  }
  console.info('[dsh-keep-fit] client module active')

  // 重启后入口不见时，用 __keepFitDiagnose() 现场取证：注册是否还在、被谁适配、面板有没有渲染。
  // 实例列表做成累积式：任何一次 apply 都留下痕迹，方便判断是否被重新应用/卸载。
  if (typeof window !== 'undefined') {
    const w = window as any
    const previous = Array.isArray(w.__keepFitInstances) ? w.__keepFitInstances : []
    previous.push({ at: Date.now(), slots })
    w.__keepFitInstances = previous.slice(-5)
    w.__keepFitDiagnose = () => ({
      ...diagnose(slots),
      instances: (w.__keepFitInstances || []).map((row: any, index: number) => {
        const view = diagnose(row.slots)
        return { at: row.at, entries: view.entries, domRows: view.domRows }
      }),
    })
  }
}

/** 侧栏入口的诊断信息（只读，不改变任何状态）。 */
export function diagnose(slots: any): Record<string, unknown> {
  const out: Record<string, unknown> = { panelId: PANEL_ID, inject: [...inject] }
  try {
    const all = typeof slots.entries === 'function' ? slots.entries('sidebar.panellist') : []
    out.entries = all.map((entry: any) => ({
      id: entry?.options?.id,
      order: entry?.options?.order,
      locale: entry?.options?.locale,
      hasFactory: typeof entry?.factory === 'function' || typeof entry?.Factory === 'function',
    }))
  } catch (error) {
    out.entriesError = String(error)
  }
  try {
    out.injectedSlots = typeof slots.injected === 'function' ? slots.injected() : undefined
  } catch (error) {
    out.injectedError = String(error)
  }
  try {
    out.domRows = [...document.querySelectorAll('[class*="panelRow"], [class*="panelEntry"]')].map((el) =>
      (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24),
    )
  } catch (error) {
    out.domError = String(error)
  }
  return out
}

/**
 * 模块导出只能有：inject（数据）+ apply（插件入口）。
 * 其余一律挂到 window 上给调试/自检用 —— 平台的 loader 会把任何“活函数导出”当成
 * service 注入校验，多导出一个就变成 "1 entry did not activate" / "import failed"。
 */
if (typeof window !== 'undefined') {
  const w = window as any
  w.__keepFitStore = store
  w.__keepFitRefresh = () => store.refresh()
  w.__keepFitDebug = { mutate, fetchJson, downloadText, PanelView, PanelIcon, PANEL_ID, AboutDialog, PluginHeader, HistoryView }
}
