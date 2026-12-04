/**
 * 计划模板：把常用的训练组合存成模板，之后在「今日计划」里一键套用。
 */
import React from 'react'
import type { Plan, PlanItem, Template } from '@shared/types'
import { REST_DEFAULT } from '@shared/exercises'
import { useAutoNotice, useStateSafe } from '../hooks'
import { blankItem, itemTitle, planReps, uid } from '../logic'
import { Btn, Empty, Field, ItemEditor, Msg } from '../components/basic'
import { t } from '../i18n'

export interface TemplatesViewProps {
  data: { templates: Template[] }
  saveTemplate?: (path: string, body: unknown, okText: string) => Promise<{ ok: boolean; message: string }>
}

function emptyTemplate(): Template {
  return { id: '', name: '', note: '', createdAt: '', updatedAt: '', items: [blankItem()] }
}

export function TemplatesView(props: TemplatesViewProps) {
  const { data, saveTemplate } = props
  const [draft, setDraft] = useStateSafe<Template>(emptyTemplate)
  // 提示条 5 秒后自动消失（各分页统一，见 hooks.useAutoNotice）
  const [message, setMessage] = useAutoNotice<{ tone: 'ok' | 'err'; text: string }>()
  const [busy, setBusy] = useStateSafe(false)
  const templates = data.templates || []

  const call = async (path: string, body: unknown, okText: string) => {
    if (!saveTemplate) return
    setBusy(true)
    try {
      const result = await saveTemplate(path, body, okText)
      setMessage({ tone: result.ok ? 'ok' : 'err', text: result.message })
      if (result.ok) setDraft(emptyTemplate())
    } finally {
      setBusy(false)
    }
  }

  const patchItem = (index: number, next: PlanItem) => {
    const items = draft.items.slice()
    items[index] = next
    setDraft({ ...draft, items })
  }

  const save = () => {
    const name = (draft.name || '').trim()
    if (!name) {
      setMessage({ tone: 'err', text: t('模板需要一个名字') })
      return
    }
    const template: Template = {
      ...draft,
      id: draft.id || uid('tpl'),
      name,
      items: (draft.items.length ? draft.items : [blankItem()]).map((item) => ({ ...item, id: item.id || uid('item'), restSeconds: Number((item as any).restSeconds ?? (item as any).rest) || REST_DEFAULT })),
    }
    void call('template.save', { template }, t('已保存模板「{name}」', { name }))
  }

  return React.createElement(
    'div',
    { className: 'kf-list' },
    React.createElement(Msg, { tone: message ? message.tone : 'ok' }, message ? message.text : ''),
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement('b', null, t('已有模板（{n}）', { n: templates.length })),
      templates.length === 0
        ? React.createElement(Empty, null, t('还没有模板，把常用组合存下来，之后一点就能套用'))
        : React.createElement(
            'div',
            { className: 'kf-list' },
            templates.map((template) =>
              React.createElement(
                'div',
                { key: template.id, className: 'kf-card', style: { gap: '6px' } },
                React.createElement(
                  'div',
                  { className: 'kf-row kf-row-between' },
                  React.createElement('b', null, template.name || t('未命名模板')),
                  React.createElement(
                    'span',
                    { className: 'kf-pill', title: t('计时项目（平板支撑）按 10 秒 ≈ 1 个当量折算') },
                    t('{n} 个当量', { n: planReps(template as unknown as Plan) }),
                  ),
                ),
                React.createElement(
                  'div',
                  { className: 'kf-row' },
                  (template.items || []).map((item, index) => React.createElement('span', { key: `${item.id || index}`, className: 'kf-pill' }, itemTitle(item))),
                ),
                React.createElement(
                  'div',
                  { className: 'kf-row' },
                  React.createElement(Btn, { onClick: () => setDraft({ ...template, items: (template.items || []).map((item) => ({ ...item })) }) }, t('编辑')),
                  React.createElement(Btn, { kind: 'danger', disabled: busy, onClick: () => void call('template.delete', { id: template.id }, t('已删除该模板')) }, t('删除')),
                ),
              ),
            ),
          ),
    ),
    React.createElement(
      'div',
      { className: 'kf-card' },
      React.createElement('b', null, draft.id ? t('编辑模板') : t('新建模板')),
      React.createElement(
        'div',
        { className: 'kf-row' },
        React.createElement(
          Field,
          { label: t('名称') },
          React.createElement('input', {
            className: 'kf-input',
            placeholder: t('例如：晨练三件套'),
            value: draft.name,
            onChange: (event: any) => setDraft({ ...draft, name: event.target.value }),
          }),
        ),
      ),
      React.createElement(
        'div',
        { className: 'kf-list' },
        draft.items.map((item, index) =>
          React.createElement(ItemEditor, {
            key: `${item.id || 'new'}-${index}`,
            item,
            onChange: (next: PlanItem) => patchItem(index, next),
            onRemove: () => {
              const items = draft.items.slice()
              items.splice(index, 1)
              setDraft({ ...draft, items: items.length ? items : [blankItem()] })
            },
          }),
        ),
      ),
      React.createElement(
        'div',
        { className: 'kf-row' },
        React.createElement(Btn, { onClick: () => setDraft({ ...draft, items: [...draft.items, blankItem()] }) }, t('＋ 添加训练项目')),
        React.createElement(Btn, { kind: 'primary', disabled: busy, onClick: save }, draft.id ? t('保存修改') : t('保存模板')),
        draft.id ? React.createElement(Btn, { onClick: () => setDraft(emptyTemplate()) }, t('取消编辑')) : null,
      ),
    ),
  )
}
