/**
 * 图表：优先用宿主提供的 AXI 图表宿主，拿不到就退化成 MiniBars。
 *
 * AXI 的依赖通过 __ModuleLoader__ 的模块表取（require('@deepseek-ai/dsh-client-ui-primitives')），
 * 这是宿主给插件的正式入口；任何一步缺失都只是“没有图表”，不影响功能。
 */
import React from 'react'
import { MiniBars } from './basic'

export interface ChartRow {
  label: string
  value: number
  title?: string
}

function moduleTable(): any {
  if (typeof window === 'undefined') return null
  const global = window as any
  const probe = global.__keepFitLoaderProbe
  if (probe && probe.modules) return probe.modules
  return global.__ModuleLoader__ && global.__ModuleLoader__.modules ? global.__ModuleLoader__.modules : null
}

let axiCache: any
let axiTried = false

/** 取 AXI 图表宿主；取不到返回 null（不抛错）。 */
export function axi(): any {
  if (axiTried) return axiCache
  axiTried = true
  try {
    const table = moduleTable()
    if (!table) return (axiCache = null)
    if (typeof table.get === 'function') axiCache = table.get('@deepseek-ai/dsh-client-ui-primitives') || null
    else axiCache = table['@deepseek-ai/dsh-client-ui-primitives'] || null
  } catch {
    axiCache = null
  }
  return axiCache
}

/**
 * @param kind bar | line
 * @param series 已经算好的 { label, value } 列表（label 是 X 轴分类）
 */
export function Chart(props: { kind?: 'bar' | 'line'; series: ChartRow[]; title?: string; height?: number }) {
  const { kind = 'bar', series, title, height = 200 } = props
  const host = axi()
  const chart = host && (host.AXI || host)
  if (!chart || typeof chart !== 'function') return React.createElement(MiniBars, { series, label: title })
  try {
    const data = series.map((row) => ({ label: row.label, value: row.value }))
    return React.createElement(chart, {
      type: kind === 'line' ? 'line' : 'bar',
      data,
      xField: 'label',
      yField: 'value',
      height,
      legend: false,
      title,
    })
  } catch {
    return React.createElement(MiniBars, { series, label: title })
  }
}
