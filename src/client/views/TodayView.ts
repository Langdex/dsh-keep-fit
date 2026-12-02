/**
 * 今日计划：新建 / 编辑 / 从模板套用 / 打卡 / 撤销打卡。
 *
 * 数据落盘规则：一条计划就是“某一天的一个训练”，同一天可以有多条。
 * 点“打卡”时后端会把它写进 logs（历史 + 统计都从这里读）。
 */
import React from 'react'
import type { Plan, PlanItem, Template } from '@shared/types'
import { dateKey } from '@shared/date'
import { REST_DEFAULT } from '@shared/exercises'
import { useStateSafe } from '../hooks'
import { blankItem, itemSummary, planDone, planReps, planSets, uid } from '../logic'
import { Btn, Empty, Field, ItemEditor, Msg } from '../components/basic'

export interface TodayViewProps {
  data: { plans: Plan[]; templates: Template[] }
  onSaved?: (result: { ok: boolean; message: string }) => void
  savePlan?: (path: string, body: unknown, okText: string) => Promise<{ ok: boolean; message: string }>
}

function emptyDraft(): Plan {
  return { id: '', date: dateKey(), name: '', note: '', templateId: '', done: false, doneAt: '', createdAt: '', updatedAt: '', items: [blankItem()] }
}

export function TodayView(props: TodayViewProps) {
  const { data, onSaved, savePlan } = props
  const today = dateKey()
  const [draft, setDraft] = useStateSafe<Plan>(emptyDraft)
  const [message, setMessage] = useStateSafe<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useStateSafe(false)

  const plans = (data.plans || []).filter((plan) => plan.date === today)
  const templates = data.templates || []

  const call = async (path: string, body: unknown, okText: string) => {
    if (!savePlan) return { ok: false, message: '数据接口未就绪' }
    setBusy(true)
    try {
      const result = await savePlan(path, body, okText)
      setMessage({ tone: result.ok ? 'ok' : 'err', text: result.message })
      if (result.ok && onSaved) onSaved(result)
      return result
    } finally {
      setBusy(false)
    }
  }

  const patchItem = (index: number, next: PlanItem) => {
    const items = draft.items.slice()
    items[index] = next
    setDraft({ ...draft, items })
  }

  const removeItem = (index: number) => {
    const items = draft.items.slice()
    items.splice(index, 1)
    setDraft({ ...draft, items: items.length ? items : [blankItem()] })
  }

  const save = async () => {
    const name = (draft.name || '').trim() || '今日训练'
    const plan: Plan = { ...draft, id: draft.id || uid('plan'), date: draft.date || today, name, items: draft.items.length ? draft.items : [blankItem()] }
    plan.items = plan.items.map((item) => ({ ...item, id: item.id || uid('item'), restSeconds: Number((item as any).restSeconds ?? (item as any).rest) || REST_DEFAULT }))
    const result = await call('plan.save', { plan }, `已保存「${name}」`)
    if (result.ok) setDraft(emptyDraft())
  }

  const useTemplate = (template: Template) => {
    setDraft({
      id: '',
      date: today,
      name: template.name || '今日训练',
      note: template.note || '',
      templateId: template.id || '',
      done: false,
      doneAt: '',
      createdAt: '',
      updatedAt: '',
      items: (template.items || []).map((item) => ({ ...item, id: uid('item') })),
    })
    setMessage({ tone: 'ok', text: `已套用模板「${template.name}」，确认后点保存` })
  }

  return React.createElement(
    'div',
    { className: 'kf-list' },
    React.createElement(Msg, { tone: message ? message.tone : 'ok' }, message ? message.text : ''),

    // 今天的计划列表
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement('div', { className: 'kf-row kf-row-between' }, React.createElement('b', null, `今天（${today}）`), React.createElement('span', { className: 'kf-muted' }, `共 ${plans.length} 条`)),
      plans.length === 0
        ? React.createElement(Empty, null, '今天还没有训练计划，先在下面新建一条')
        : React.createElement(
            'div',
            { className: 'kf-list' },
            plans.map((plan) =>
              React.createElement(
                'div',
                { key: plan.id || plan.name, className: 'kf-card', style: { gap: '6px' } },
                React.createElement(
                  'div',
                  { className: 'kf-row kf-row-between' },
                  React.createElement('b', null, plan.name || '未命名训练'),
                  React.createElement(
                    'span',
                    { className: 'kf-row' },
                    React.createElement('span', { className: 'kf-pill' }, planDone(plan) ? '已打卡' : '未打卡'),
                    React.createElement('span', { className: 'kf-muted' }, `${planReps(plan)} 个当量 · ${planSets(plan)} 组`),
                  ),
                ),
                React.createElement('div', { className: 'kf-row' }, (plan.items || []).map((item, index) => React.createElement('span', { key: `${item.id || index}`, className: 'kf-pill' }, `${itemSummary(item)} · ${item.feeling || '正常'}`))),
                plan.note ? React.createElement('div', { className: 'kf-muted' }, plan.note) : null,
                React.createElement(
                  'div',
                  { className: 'kf-row' },
                  planDone(plan)
                    ? React.createElement(Btn, { disabled: busy, onClick: () => void call('plan.cancel', { id: plan.id }, '已撤销打卡') }, '撤销打卡')
                    : React.createElement(Btn, { kind: 'primary', disabled: busy, onClick: () => void call('plan.checkin', { id: plan.id }, `已完成「${plan.name || '训练'}」，已打卡`) }, '打卡'),
                  React.createElement(Btn, { onClick: () => setDraft({ ...plan, items: (plan.items || []).map((item) => ({ ...item })) }) }, '编辑'),
                  React.createElement(Btn, { kind: 'danger', disabled: busy, onClick: () => void call('plan.delete', { id: plan.id }, '已删除该计划（训练记录保留）') }, '删除'),
                ),
              ),
            ),
          ),
    ),

    // 新建 / 编辑表单
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement('div', { className: 'kf-row kf-row-between' }, React.createElement('b', null, draft.id ? '编辑训练计划' : '新建训练计划'), templates.length ? React.createElement('span', { className: 'kf-muted' }, '可从模板套用：' + templates.map((template) => template.name).join('、')) : null),
      React.createElement('div', { className: 'kf-row' }, React.createElement(Field, { label: '名称' }, React.createElement('input', { className: 'kf-input', placeholder: '例如：晨练、胸腿日', value: draft.name, onChange: (event: any) => setDraft({ ...draft, name: event.target.value }) }))),
      React.createElement(
        'div',
        { className: 'kf-list' },
        draft.items.map((item, index) => React.createElement(ItemEditor, { key: `${item.id || 'new'}-${index}`, item, onChange: (next: PlanItem) => patchItem(index, next), onRemove: () => removeItem(index) })),
      ),
      React.createElement(
        'div',
        { className: 'kf-row' },
        React.createElement(Btn, { onClick: () => setDraft({ ...draft, items: [...draft.items, blankItem()] }) }, '＋ 添加训练项目'),
        React.createElement(Btn, { kind: 'primary', disabled: busy, onClick: () => void save() }, draft.id ? '保存修改' : '保存计划'),
        draft.id ? React.createElement(Btn, { onClick: () => setDraft(emptyDraft()) }, '取消编辑') : null,
        templates.length ? React.createElement('span', { className: 'kf-grow' }) : null,
        templates.map((template) => React.createElement(Btn, { key: template.id, onClick: () => useTemplate(template) }, `套用「${template.name}」`)),
      ),
    ),
  )
}
