/**
 * 客户端的语言上下文：模块级「当前语言」+ t()。
 *
 * 为什么不走 React context：视图组件都是普通函数组件、由手写 createElement 拼装，
 * 走 context 需要到处包 Provider；而切换语言本身会触发整棵树重渲染
 * （store 刷新 → 快照变化），所以只要在渲染前把模块级变量更新掉就够了。
 */
import { resolveLocale, tr } from '@shared/i18n'
import type { Locale, LocalePreference } from '@shared/i18n'

let current: Locale = 'zh-CN'

/** 平台语言：宿主把界面语言写在 <html lang> 上，兜底用 navigator.language。 */
export function platformLocale(): Locale {
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      const lang = document.documentElement.getAttribute('lang')
      if (lang) return resolveLocale(lang)
    }
    if (typeof navigator !== 'undefined' && navigator.language) return resolveLocale(navigator.language)
  } catch {
    /* 拿不到就当没设置 */
  }
  return 'zh-CN'
}

/**
 * 实际生效的语言：插件设置优先，没设置就跟平台语言，再没有就是中文。
 * 浏览器里 `<html lang>` 先于 navigator.language，因为前者是宿主真实在用语言。
 */
export function effectiveLocale(preference: LocalePreference | string | undefined | null): Locale {
  if (preference === 'zh-CN' || preference === 'en') return preference
  return platformLocale()
}

export function setLocale(next: Locale): void {
  current = next
}

export function locale(): Locale {
  return current
}

/** 取一条文案（当前语言）。 */
export function t(text: string, params?: Record<string, string | number>): string {
  return tr(current, text, params)
}

/** 项目名/感受/单位这类「数据里的中文」，在展示层翻一下。 */
export function tText(value: string): string {
  return value ? tr(current, value) : value
}
