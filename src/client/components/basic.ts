/**
 * 基础展示组件。都只吃 props、不碰数据仓，方便复用与测试。
 */
import React from 'react'
import type { PlanItem } from '@shared/types'
import { EXERCISES, FEELINGS, isTimed } from '@shared/exercises'
import { exLabel, itemSummary, repsOf } from '../logic'

export function Msg({ tone = 'ok', children }: { tone?: 'ok' | 'err' | 'info'; children?: React.ReactNode }) {
  if (!children) return null
  return React.createElement('div', { className: 'kf-msg', 'data-tone': tone }, children)
}

export function Btn(props: {
  kind?: 'primary' | 'danger' | 'plain'
  disabled?: boolean
  title?: string
  onClick?: (event: any) => void
  children?: React.ReactNode
}) {
  const { kind, disabled, title, onClick, children } = props
  return React.createElement('button', { type: 'button', className: 'kf-btn', 'data-kind': kind || 'plain', disabled: Boolean(disabled), title, onClick }, children)
}

export function Field({ label, children }: { label: string; children?: React.ReactNode }) {
  return React.createElement('label', { className: 'kf-field' }, React.createElement('span', null, label), children)
}

export function Metric({ label, value, unit }: { label: string; value: React.ReactNode; unit?: string }) {
  return React.createElement('div', { className: 'kf-metric' }, React.createElement('span', { className: 'kf-muted' }, label), React.createElement('b', null, value, unit ? ` ${unit}` : ''))
}

export function Empty({ children }: { children?: React.ReactNode }) {
  return React.createElement('div', { className: 'kf-empty' }, children)
}

export function ExerciseSelect({ value, onChange }: { value: string; onChange?: (next: string) => void }) {
  return React.createElement(
    'select',
    { className: 'kf-select', value, onChange: (event: any) => onChange && onChange(event.target.value) },
    EXERCISES.map((exercise) => React.createElement('option', { key: exercise.id, value: exercise.id }, exercise.label)),
  )
}

export function FeelingSelect({ value, onChange }: { value: string; onChange?: (next: string) => void }) {
  const options = FEELINGS.includes(value as any) ? FEELINGS : [...FEELINGS, value]
  return React.createElement(
    'select',
    { className: 'kf-select', value, onChange: (event: any) => onChange && onChange(event.target.value) },
    options.map((feeling) => React.createElement('option', { key: feeling, value: feeling }, feeling)),
  )
}

/**
 * 单条训练项目的编辑行：项目 / 个数或持续时间 / 组数 / 休息秒数 / 感受 / 删除。
 */
export function ItemEditor(props: { item: PlanItem; onChange?: (next: PlanItem) => void; onRemove?: () => void }) {
  const { item, onChange, onRemove } = props
  const legacy = item as PlanItem & { rest?: number }
  const rest = Number(legacy.restSeconds ?? legacy.rest) || 0
  const patch = (next: Partial<PlanItem>) => onChange && onChange({ ...item, ...next })
  return React.createElement(
    'div',
    { className: 'kf-item' },
    React.createElement(ExerciseSelect, { value: item.exerciseId, onChange: (exerciseId: string) => patch({ exerciseId }) }),
    isTimed(item.exerciseId)
      ? React.createElement(Field, { label: '持续时间（秒）' }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 5, value: item.duration ?? 60, onChange: (event: any) => patch({ duration: Number(event.target.value) }) }))
      : React.createElement(Field, { label: '次数（个）' }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 1, value: item.reps ?? 12, onChange: (event: any) => patch({ reps: Number(event.target.value) }) })),
    React.createElement(Field, { label: '组数' }, React.createElement('input', { className: 'kf-input', type: 'number', min: 1, step: 1, value: item.sets ?? 3, onChange: (event: any) => patch({ sets: Number(event.target.value) }) })),
    React.createElement(Field, { label: '休息（秒）' }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 15, value: rest, onChange: (event: any) => patch({ restSeconds: Number(event.target.value), rest: Number(event.target.value) }) })),
    React.createElement(Field, { label: '训练感受' }, React.createElement(FeelingSelect, { value: item.feeling || '正常', onChange: (feeling: string) => patch({ feeling }) })),
    React.createElement('div', { className: 'kf-row' }, React.createElement(Btn, { kind: 'danger', onClick: onRemove, title: '删除这一项' }, '删除')),
  )
}

/** 一条计划的项目摘要行（只读）。 */
export function ItemLine({ item }: { item: PlanItem }) {
  return React.createElement(
    'span',
    { className: 'kf-pill', title: `约 ${repsOf(item)} 个当量` },
    `${exLabel(item.exerciseId)} ${itemSummary(item)} · 休息 ${Number((item as any).restSeconds ?? (item as any).rest) || 0}s · ${item.feeling || '正常'}`,
  )
}

/** 没有图表宿主时的兜底：纯 div 柱状图。 */
export function MiniBars({ series, label }: { series: { label: string; value: number; title?: string }[]; label?: string }) {
  const max = Math.max(1, ...series.map((row) => row.value))
  return React.createElement(
    'div',
    { className: 'kf-chart' },
    label ? React.createElement('span', { className: 'kf-muted' }, label) : null,
    React.createElement(
      'div',
      { className: 'kf-bars' },
      series.map((row) =>
        React.createElement('div', {
          key: row.label,
          title: row.title || `${row.label}: ${row.value}`,
          style: { width: '10px', height: `${Math.max(2, Math.round((row.value / max) * 100))}%`, borderRadius: '3px', background: 'rgba(64,120,240,0.75)' },
        }),
      ),
    ),
    React.createElement(
      'div',
      { className: 'kf-list' },
      series.map((row) =>
        React.createElement(
          'div',
          { key: `t-${row.label}`, className: 'kf-bar-row' },
          React.createElement('span', { className: 'kf-bar-label' }, row.label),
          React.createElement('span', { className: 'kf-bar-track' }, React.createElement('span', { className: 'kf-bar-fill', style: { width: `${Math.round((row.value / max) * 100)}%` } })),
          React.createElement('span', { className: 'kf-bar-value' }, String(row.value)),
        ),
      ),
    ),
  )
}
