/**
 * 统计：按日 / 按周 / 按月看当量与组数，或按训练项目排行，并可导出 Markdown。
 *
 * 排行模式复用同一份按范围筛出来的 logs，只是换一种聚合口径，避免两套口径打架。
 */
import React from 'react'
import type { KeepFitData, Log, StatsScope } from '@shared/types'
import { dateKey } from '@shared/date'
import { EXERCISE_MAP, isTimed } from '@shared/exercises'
import { useStateSafe } from '../hooks'
import { buildStats } from '../stats'
import { repsOf } from '../logic'
import { Btn, MiniBars, Msg, Metric } from '../components/basic'
import { Chart } from '../components/chart'
import type { ChartRow } from '../components/chart'

export interface StatsViewProps {
  data: KeepFitData
  onSaved?: () => void
  fetchJson?: <T = any>(path: string, body?: unknown) => Promise<T>
  downloadText?: (filename: string, content: string, mime?: string) => void
}

const SCOPES: { key: StatsScope; label: string }[] = [
  { key: 'day', label: '按日' },
  { key: 'week', label: '按周' },
  { key: 'month', label: '按月' },
]

const DIMENSIONS: { key: 'time' | 'exercise'; label: string }[] = [
  { key: 'time', label: '按日期' },
  { key: 'exercise', label: '按训练项目' },
]

function filenameOf(scope: StatsScope, dimension: string, from: string, to: string): string {
  return `健身打卡-${dimension === 'exercise' ? '按训练项目' : scope}-${from}${to && to !== from ? '_' + to : ''}.md`
}

export function StatsView(props: StatsViewProps) {
  const { data, fetchJson, downloadText } = props
  const [scope, setScope] = useStateSafe<StatsScope>('week')
  const [dimension, setDimension] = useStateSafe<'time' | 'exercise'>('time')
  const [anchor, setAnchor] = useStateSafe(dateKey())
  const [message, setMessage] = useStateSafe<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useStateSafe(false)

  const stats = buildStats(data, scope, anchor, dimension === 'exercise')
  const exerciseRows = dimension === 'exercise' ? [...(stats.byExercise || stats.exerciseRows)].sort((a, b) => b.equivalent - a.equivalent || b.sets - a.sets) : []
  const seriesRows: ChartRow[] = stats.series.map((row) => ({ label: row.date.slice(5), value: Number(row.equivalent) || 0, title: `${row.date}：${row.equivalent} 个当量 / ${row.sets} 组` }))

  const exportMarkdown = async (writeToServer: boolean) => {
    if (!fetchJson || !downloadText) {
      setMessage({ tone: 'err', text: '导出接口未就绪' })
      return
    }
    setBusy(true)
    try {
      const query = `scope=${encodeURIComponent(scope)}&anchor=${encodeURIComponent(anchor)}&by=${dimension}${writeToServer ? '&write=1' : ''}`
      const payload = await fetchJson<{ markdown?: string; filename?: string; path?: string }>(`stats.export?${query}&format=json`)
      const markdown = payload.markdown || ''
      if (!markdown) throw new Error('导出内容为空')
      const filename = payload.filename || filenameOf(scope, dimension, stats.from, stats.to)
      downloadText(filename, markdown)
      setMessage({ tone: 'ok', text: writeToServer ? `已导出并保存到 ${payload.path || '数据目录/reports'}` : `已导出 ${filename}` })
    } catch (error) {
      setMessage({ tone: 'err', text: (error as Error).message || String(error) })
    } finally {
      setBusy(false)
    }
  }

  return React.createElement(
    'div',
    { className: 'kf-list' },
    React.createElement(Msg, { tone: message ? message.tone : 'ok' }, message ? message.text : ''),
    React.createElement(
      'div',
      { className: 'kf-row kf-row-between' },
      React.createElement(
        'div',
        { className: 'kf-tabs' },
        SCOPES.map((option) => React.createElement('button', { key: option.key, type: 'button', className: 'kf-tab', 'data-active': String(scope === option.key), onClick: () => setScope(option.key) }, option.label)),
      ),
      React.createElement(
        'span',
        { className: 'kf-anchor' },
        React.createElement('span', { className: 'kf-muted' }, '统计基准日'),
        React.createElement('input', { className: 'kf-input', type: 'date', value: anchor, style: { width: '150px' }, onChange: (event: any) => setAnchor(event.target.value || dateKey()) }),
        React.createElement(Btn, { onClick: () => setAnchor(dateKey()) }, '回到今天'),
      ),
    ),
    React.createElement(
      'div',
      { className: 'kf-tabs' },
      DIMENSIONS.map((option) => React.createElement('button', { key: option.key, type: 'button', className: 'kf-tab', 'data-active': String(dimension === option.key), onClick: () => setDimension(option.key) }, option.label)),
    ),
    React.createElement(
      'div',
      { className: 'kf-muted' },
      `${stats.from} ~ ${stats.to} · 共 ${stats.dayCount} 天 · 打卡 ${(data.logs || []).filter((log) => log.date >= stats.from && log.date <= stats.to).length} 次`,
    ),
    React.createElement(
      'div',
      { className: 'kf-card kf-grid' },
      React.createElement(Metric, { label: '总当量', value: stats.equivalent }),
      React.createElement(Metric, { label: '总组数', value: stats.sets }),
      React.createElement(Metric, { label: '训练项目', value: stats.exerciseRows.length, unit: '项' }),
    ),
    dimension === 'time'
      ? React.createElement('div', { className: 'kf-card' }, React.createElement(Chart, { kind: 'bar', series: seriesRows, title: '每日当量' }))
      : React.createElement(
          'div',
          { className: 'kf-card' },
          exerciseRows.length === 0
            ? React.createElement('div', { className: 'kf-empty' }, '这段时间没有训练记录')
            : React.createElement(MiniBars, {
                label: '按训练项目的当量',
                series: exerciseRows.map((row) => ({ label: row.label, value: Math.round(row.equivalent), title: `${row.label}：${Math.round(row.equivalent)} 个当量 / ${row.sets} 组 / ${row.times} 次` })),
              }),
        ),
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement('div', { className: 'kf-row kf-row-between' }, React.createElement('b', null, '导出'), React.createElement('span', { className: 'kf-muted' }, 'Markdown 报告可以贴进笔记或聊天')),
      React.createElement(
        'div',
        { className: 'kf-row' },
        React.createElement(Btn, { kind: 'primary', disabled: busy, onClick: () => void exportMarkdown(false) }, '导出 Markdown'),
        React.createElement(Btn, { disabled: busy, onClick: () => void exportMarkdown(true) }, '导出并保存到数据目录'),
      ),
    ),
    dimension === 'exercise'
      ? React.createElement(
          'table',
          { className: 'kf-table' },
          React.createElement(
            'thead',
            null,
            React.createElement('tr', null, React.createElement('th', null, '训练项目'), React.createElement('th', null, '次数'), React.createElement('th', null, '组数'), React.createElement('th', null, '当量')),
          ),
          React.createElement(
            'tbody',
            null,
            exerciseRows.map((row) =>
              React.createElement('tr', { key: row.exerciseId }, React.createElement('td', null, row.label), React.createElement('td', null, String(row.times)), React.createElement('td', null, String(row.sets)), React.createElement('td', null, String(Math.round(row.equivalent)))),
            ),
          ),
        )
      : null,
  )
}

/** 仅用于测试/调试：把一条训练记录折算成当量。 */
export function logReps(log: Log): number {
  return (log.items || []).reduce((sum, item) => sum + repsOf(item) * (Number(item.sets) || 1), 0)
}
