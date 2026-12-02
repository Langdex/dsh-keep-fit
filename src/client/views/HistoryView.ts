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
import { EXERCISE_MAP } from '@shared/exercises'
import { useStateSafe } from '../hooks'
import { Btn, Empty, Msg } from '../components/basic'

export interface HistoryViewProps {
  data: { logs: Log[] }
  onChanged?: () => void
  fetchJson?: <T = any>(path: string, body?: unknown) => Promise<T>
  mutate?: (path: string, body?: unknown, okText?: string) => Promise<{ ok: boolean; message: string }>
}

function logItems(log: Log): { label: string; summary: string }[] {
  return (log.items || []).map((item) => {
    const exercise = EXERCISE_MAP.get(item.exerciseId)
    const label = exercise ? exercise.label : item.exerciseId
    const summary = exercise && exercise.timed ? `${item.duration || 0} 秒 × ${item.sets || 1} 组` : `${item.reps || 0} 个 × ${item.sets || 1} 组`
    return { label, summary }
  })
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
  const [message, setMessage] = useStateSafe<{ tone: 'ok' | 'err'; text: string } | null>(null)
  /** 本地“已清空时间戳”：删除成功后立刻隐藏旧记录，不必等刷新往返。 */
  const [clearedAt, setClearedAt] = useStateSafe(0)

  const logs = clearedAt ? [] : data.logs || []

  const clearHistory = async () => {
    if (!mutate) {
      setMessage({ tone: 'err', text: '数据接口未就绪' })
      return
    }
    setBusy(true)
    try {
      const result = await mutate('history.clear', {}, '已清空历史记录')
      if (result.ok) {
        setClearedAt(Date.now())
        setMessage({ tone: 'ok', text: '历史记录和统计已经一起清空' })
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
      setMessage({ tone: 'err', text: '数据接口未就绪' })
      return
    }
    setBusy(true)
    try {
      const payload = await fetchJson<{ launched?: boolean; error?: string; path?: string }>('data.reveal', {})
      if (payload.launched !== true) throw new Error(payload.error || '没能启动文件管理器')
      setMessage({ tone: 'ok', text: `已在文件管理器中打开所在目录并选中 dsh-keep-fit.json：${payload.path || ''}` })
    } catch (error) {
      setMessage({ tone: 'err', text: `打开文件失败：${(error as Error).message || String(error)}` })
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
        React.createElement('b', null, '训练历史'),
        React.createElement(
          'span',
          { className: 'kf-row' },
          React.createElement(Btn, { disabled: busy, onClick: () => void revealFile(), title: '在文件管理器中定位 dsh-keep-fit.json' }, '打开文件'),
          confirming
            ? React.createElement(Btn, { kind: 'danger', disabled: busy, onClick: () => void clearHistory() }, '确认清空')
            : React.createElement(Btn, { kind: 'danger', disabled: busy || empty, onClick: () => setConfirming(true) }, '删除历史'),
          confirming ? React.createElement(Btn, { onClick: () => setConfirming(false) }, '取消') : null,
        ),
      ),
      React.createElement(Msg, { tone: message ? message.tone : 'ok' }, message ? message.text : ''),
      confirming ? React.createElement('div', { className: 'kf-hint' }, '将删除所有历史训练记录（包括已打卡和未打卡的计划记录），统计数字会同步归零；计划模板不受影响。') : null,
      empty
        ? React.createElement(Empty, null, '还没有训练记录，去「今日计划」打卡一次看看')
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
                  React.createElement(
                    'div',
                    { className: 'kf-row kf-row-between' },
                    React.createElement('b', null, log.planName || '训练'),
                    React.createElement('span', { className: 'kf-muted' }, `${log.date || dateKey()} · ${log.checkinAt ? String(log.checkinAt).slice(0, 16).replace('T', ' ') : ''}`),
                  ),
                  React.createElement('div', { className: 'kf-row' }, logItems(log).map((row, index) => React.createElement('span', { key: `${row.label}-${index}`, className: 'kf-pill' }, `${row.label} ${row.summary}`))),
                  React.createElement('span', { className: 'kf-muted' }, `合计约 ${itemsReps(log)} 个当量`),
                ),
              ),
          ),
    ),
  )
}
