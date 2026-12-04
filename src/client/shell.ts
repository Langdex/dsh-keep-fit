/**
 * 面板外壳：标题 + 四个分页（今日计划 / 计划模板 / 统计 / 历史）。
 *
 * 这里是唯一订阅数据仓的组件：子视图只收 props，
 * 这样每个分页都能单独渲染测试，也不会各自发起重复请求。
 */
import React from 'react'
import { dateKey } from '@shared/date'
import { LOCALE_LABELS, otherLocale } from '@shared/i18n'
import { useAutoNotice, useStore, useStateSafe, useEffectSafe } from './hooks'
import { TodayView } from './views/TodayView'
import { TemplatesView } from './views/TemplatesView'
import { StatsView } from './views/StatsView'
import { HistoryView } from './views/HistoryView'
import { Msg } from './components/basic'
import { PluginHeader } from './components/PluginHeader'
import { DumbbellIcon } from './PanelIcon'
import { locale, t } from './i18n'

const TABS = [
  { key: 'today', label: '今日计划' },
  { key: 'templates', label: '计划模板' },
  { key: 'stats', label: '统计' },
  { key: 'history', label: '历史' },
] as const

export interface PanelViewProps {
  title?: () => string
  fetchJson?: <T = any>(path: string, body?: unknown) => Promise<T>
  downloadText?: (filename: string, content: string, mime?: string) => void
}

export function PanelView(props: PanelViewProps) {
  const [tab, setTab] = useStateSafe<string>('today')
  const store = useStore()
  const heading = props.title ? props.title() : t('健身打卡')

  useEffectSafe(() => {
    if (!store.loaded) void store.refresh()
    // 只在首次挂载时拉一次；之后的刷新由写操作驱动。
  }, [])

  // 数据仓的错误也按统一口径 5 秒后消失：真正的「还没加载出来」由 body 里的空态兜着，
  // 顶部这条只是“刚刚失败过”的临时提示，不该一直挂着占位置。
  const [errorNotice, setErrorNotice] = useAutoNotice<string>()
  useEffectSafe(() => {
    if (store.error) setErrorNotice(store.error)
  }, [store.error])

  /**
   * 语言切换：写进数据文件后 mutate 内部会 refresh，
   * refresh 在 setState 之前就把模块级语言换掉，所以这一帧渲染出来就是新语言。
   */
  const switchLocale = (): void => {
    const next = otherLocale(locale())
    void store.mutate('settings.save', { locale: next }, '')
  }

  const body = !store.loaded
    ? React.createElement('div', { className: 'kf-empty' }, store.error ? t('加载失败：{msg}', { msg: store.error }) : t('正在加载数据…'))
    : tab === 'templates'
      ? React.createElement(TemplatesView, { data: store.data, saveTemplate: store.mutate })
      : tab === 'stats'
        ? React.createElement(StatsView, { data: store.data, onSaved: () => void store.refresh(), fetchJson: store.fetchJson, downloadText: props.downloadText })
        : tab === 'history'
          ? React.createElement(HistoryView, { data: store.data, onChanged: () => void store.refresh(), fetchJson: store.fetchJson, mutate: store.mutate })
          : React.createElement(TodayView, { data: store.data, onSaved: () => undefined, savePlan: store.mutate })

  return React.createElement(
    'div',
    { className: 'kf-root' },
    React.createElement(PluginHeader, {
      icon: React.createElement(DumbbellIcon, { size: 18 }),
      title: heading,
      subtitle: `${dateKey()} · ${t('记录今天的训练，打卡后进历史与统计')}`,
      fetchJson: store.fetchJson || props.fetchJson,
      localeLabel: LOCALE_LABELS[otherLocale(locale())],
      onToggleLocale: switchLocale,
    }),
    errorNotice ? React.createElement(Msg, { tone: 'err' }, errorNotice) : null,
    React.createElement(
      'div',
      { className: 'kf-tabs' },
      TABS.map((entry) =>
        React.createElement(
          'button',
          { key: entry.key, type: 'button', className: 'kf-tab', 'data-active': String(tab === entry.key), onClick: () => setTab(entry.key) },
          t(entry.label),
        ),
      ),
    ),
    body,
  )
}
