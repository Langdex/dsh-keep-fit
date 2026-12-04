/**
 * 基础展示组件。都只吃 props、不碰数据仓，方便复用与测试。
 */
import React from 'react'
import type { PlanItem } from '@shared/types'
import { EXERCISES, FEELINGS, isTimed } from '@shared/exercises'
import { exLabel, itemSummary, repsOf } from '../logic'
import { t, tText } from '../i18n'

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
    EXERCISES.map((exercise) => React.createElement('option', { key: exercise.id, value: exercise.id }, tText(exercise.label))),
  )
}

export function FeelingSelect({ value, onChange }: { value: string; onChange?: (next: string) => void }) {
  const options = FEELINGS.includes(value as any) ? FEELINGS : [...FEELINGS, value]
  return React.createElement(
    'select',
    { className: 'kf-select', value, onChange: (event: any) => onChange && onChange(event.target.value) },
    // option 的 value 仍是中文原值（存盘口径不变），只翻显示文字。
    options.map((feeling) => React.createElement('option', { key: feeling, value: feeling }, tText(feeling))),
  )
}

/**
 * 单条训练项目的编辑行：项目 / 个数或持续时间 / 组数 / 休息秒数 / 感受 / 删除。
 *
 * 三列都要带标签：这一行是 grid + align-items:center，裸控件会比「标签+输入框」
 * 的单元格矮半行，看起来像没对齐。删除按钮同理，用一个空标签占出表头那行高度。
 */
export function ItemEditor(props: { item: PlanItem; onChange?: (next: PlanItem) => void; onRemove?: () => void }) {
  const { item, onChange, onRemove } = props
  const legacy = item as PlanItem & { rest?: number }
  const rest = Number(legacy.restSeconds ?? legacy.rest) || 0
  const patch = (next: Partial<PlanItem>) => onChange && onChange({ ...item, ...next })
  return React.createElement(
    'div',
    { className: 'kf-item' },
    React.createElement(Field, { label: t('项目') }, React.createElement(ExerciseSelect, { value: item.exerciseId, onChange: (exerciseId: string) => patch({ exerciseId }) })),
    isTimed(item.exerciseId)
      ? React.createElement(Field, { label: t('持续时间（秒）') }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 5, value: item.duration ?? 60, onChange: (event: any) => patch({ duration: Number(event.target.value) }) }))
      : React.createElement(Field, { label: t('次数（个）') }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 1, value: item.reps ?? 12, onChange: (event: any) => patch({ reps: Number(event.target.value) }) })),
    React.createElement(Field, { label: t('组数') }, React.createElement('input', { className: 'kf-input', type: 'number', min: 1, step: 1, value: item.sets ?? 3, onChange: (event: any) => patch({ sets: Number(event.target.value) }) })),
    React.createElement(Field, { label: t('休息（秒）') }, React.createElement('input', { className: 'kf-input', type: 'number', min: 0, step: 15, value: rest, onChange: (event: any) => patch({ restSeconds: Number(event.target.value), rest: Number(event.target.value) }) })),
    React.createElement(Field, { label: t('训练感受') }, React.createElement(FeelingSelect, { value: item.feeling || '正常', onChange: (feeling: string) => patch({ feeling }) })),
    React.createElement(Field, { label: ' ' }, React.createElement(Btn, { kind: 'danger', onClick: onRemove, title: t('删除这一项') }, t('删除'))),
  )
}

/** 一条计划的项目摘要行（只读）。 */
export function ItemLine({ item }: { item: PlanItem }) {
  const rest = Number((item as any).restSeconds ?? (item as any).rest) || 0
  return React.createElement(
    'span',
    { className: 'kf-pill', title: t('约 {n} 个当量', { n: repsOf(item) }) },
    t('{name} {summary} · 休息 {sec}s · {feeling}', {
      name: exLabel(item.exerciseId),
      summary: itemSummary(item),
      sec: rest,
      feeling: tText(item.feeling || t('正常')),
    }),
  )
}

/**
 * 横向条形图：每行 = 名称 + 轨道 + 数值。
 *
 * 只留横向一种——竖向柱图在 30 天（按月）时既挤又没法看具体某天，
 * 横向列表的标签能完整显示，还能滚动。
 */
export function MiniBars({ series, label }: { series: { label: string; value: number; title?: string }[]; label?: string }) {
  const max = Math.max(1, ...series.map((row) => row.value))
  return React.createElement(
    'div',
    { className: 'kf-chart' },
    label ? React.createElement('span', { className: 'kf-muted' }, label) : null,
    React.createElement(
      // 按月有 28~31 行，超出这个高度就在卡片里滚动，不把整页撑长
      'div',
      { className: 'kf-list kf-bar-scroll' },
      series.map((row) =>
        React.createElement(
          'div',
          { key: row.label, className: 'kf-bar-row' },
          React.createElement('span', { className: 'kf-bar-label', title: row.label }, row.label),
          React.createElement('span', { className: 'kf-bar-track' }, React.createElement('span', { className: 'kf-bar-fill', style: { width: `${Math.round((row.value / max) * 100)}%` } })),
          React.createElement('span', { className: 'kf-bar-value', title: row.title || `${row.label}: ${row.value}` }, String(row.value)),
        ),
      ),
    ),
  )
}
