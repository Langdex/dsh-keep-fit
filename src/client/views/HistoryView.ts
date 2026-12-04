/**
 * 历史：打卡留下来的训练记录（logs），右上角两个按钮——
 * 「打开文件」定位到数据 json；「删除历史」清空全部历史（两步确认）。
 *
 * 删除后必须让统计跟着变：请求成功后调用 onChanged() 触发全局 refresh，
 * 统计页读的是同一个 store 快照，所以数字会一起归零。
 */
import React from 'react'
import type { Log } from '@shared/types'
import { dateKey } from '@shared/date'
import { formatTime } from '@shared/time'
import { EXERCISE_MAP } from '@shared/exercises'
import { useAutoNotice, useStateSafe } from '../hooks'
import { Btn, Empty, Msg } from '../components/basic'
import { itemTitle } from '../logic'
import { t } from '../i18n'

export interface HistoryViewProps {
  data: { logs: Log[] }
  onChanged?: () => void
  fetchJson?: <T = any>(path: string, body?: unknown) => Promise<T>
  mutate?: (path: string, body?: unknown, okText?: string) => Promise<{ ok: boolean; message: string }>
}

function logItems(log: Log): string[] {
  return (log.items || []).map((item) => itemTitle(item, true))
}

export function itemsReps(log: Log): number {
  return (log.items || []).reduce((sum, item) => {
    const exercise = EXERCISE_MAP.get(item.exerciseId)
    const base = exercise && exercise.timed ? Math.round((Number(item.duration) || 0) / 10) : Number(item.reps) || 0
    return sum + base * (Number(item.sets) || 1)
  }, 0)
}

export function HistoryView(props: HistoryViewProps) {
  const { data, onChanged, fetchJson, mutate } = props
  const [confirming, setConfirming] = useStateSafe(false)
  const [busy, setBusy] = useStateSafe(false)
  // 提示条 5 秒后自动消失（和顶部「检查更新」同一个 useAutoNotice）
  const [message, setMessage] = useAutoNotice<{ tone: 'ok' | 'err'; text: string }>()
  /** 本地“已清空时间戳”：删除成功后立刻隐藏旧记录，不必等刷新往返。 */
  const [clearedAt, setClearedAt] = useStateSafe(0)

  const logs = clearedAt ? [] : data.logs || []

  const clearHistory = async () => {
    if (!mutate) {
      setMessage({ tone: 'err', text: t('数据接口未就绪') })
      return
    }
    setBusy(true)
    try {
      const result = await mutate('history.clear', {}, t('已清空历史记录'))
      if (result.ok) {
        setClearedAt(Date.now())
        setMessage({ tone: 'ok', text: t('历史记录和统计已经一起清空') })
        setConfirming(false)
        if (onChanged) onChanged()
      } else {
        setMessage({ tone: 'err', text: result.message })
      }
    } finally {
      setBusy(false)
    }
  }

  const revealFile = async () => {
    if (!fetchJson) {
      setMessage({ tone: 'err', text: t('数据接口未就绪') })
      return
    }
    setBusy(true)
    try {
      const payload = await fetchJson<{ launched?: boolean; error?: string; path?: string }>('data.reveal', {})
      if (payload.launched !== true) throw new Error(payload.error || t('没能启动文件管理器'))
      setMessage({ tone: 'ok', text: t('已在文件管理器中打开所在目录并选中 dsh-keep-fit.json：{path}', { path: payload.path || '' }) })
    } catch (error) {
      setMessage({ tone: 'err', text: t('打开文件失败：{msg}', { msg: (error as Error).message || String(error) }) })
    } finally {
      setBusy(false)
    }
  }

  const empty = logs.length === 0

  return React.createElement(
    'div',
    { className: 'kf-list' },
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement(
        'div',
        { className: 'kf-row kf-row-between' },
        React.createElement('b', null, t('训练历史 （{n}）', { n: logs.length })),
        React.createElement(
          'span',
          { className: 'kf-row' },
          React.createElement(Btn, { disabled: busy, onClick: () => void revealFile(), title: t('在文件管理器中定位 dsh-keep-fit.json') }, t('打开文件')),
          confirming
            ? React.createElement(Btn, { kind: 'danger', disabled: busy, onClick: () => void clearHistory() }, t('确认清空'))
            : React.createElement(Btn, { kind: 'danger', disabled: busy || empty, onClick: () => setConfirming(true) }, t('删除历史')),
          confirming ? React.createElement(Btn, { onClick: () => setConfirming(false) }, t('取消')) : null,
        ),
      ),
      React.createElement(Msg, { tone: message ? message.tone : 'ok' }, message ? message.text : ''),
      confirming ? React.createElement('div', { className: 'kf-hint' }, t('将删除所有历史训练记录（包括已打卡和未打卡的计划记录），统计数字会同步归零；计划模板不受影响。')) : null,
      empty
        ? React.createElement(Empty, null, t('还没有训练记录，去「今日计划」打卡一次看看'))
        : React.createElement(
            'div',
            { className: 'kf-list' },
            logs
              .slice()
              .sort((left, right) => String(right.date || '').localeCompare(String(left.date || '')))
              .map((log) =>
                React.createElement(
                  'div',
                  { key: log.id || `${log.date}-${log.planId}`, className: 'kf-card', style: { gap: '6px' } },
                  // 左边「计划日期 + 计划名称」，右边写「打卡时间 HH:mm」
                  React.createElement(
                    'div',
                    { className: 'kf-row kf-row-between' },
                    React.createElement('b', null, `${log.date || dateKey()} ${log.planName || t('训练')}`),
                    React.createElement('span', { className: 'kf-muted' }, log.checkinAt ? t('打卡时间 {time}', { time: formatTime(log.checkinAt) }) : ''),
                  ),
                  React.createElement(
                    'div',
                    { className: 'kf-row' },
                    logItems(log).map((title, index) => React.createElement('span', { key: `${title}-${index}`, className: 'kf-pill' }, title)),
                  ),
                  React.createElement('span', { className: 'kf-muted' }, t('合计约 {n} 个当量', { n: itemsReps(log) })),
                ),
              ),
          ),
    ),
  )
}
