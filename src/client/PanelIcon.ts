/**
 * 侧栏入口图标。
 *
 * 只返回一枚 16×16 的 SVG：按钮/文字/选中态都由官方 PanelRow 渲染，
 * 图标宽度直接决定右侧文字的左缘，所以这里不能自己包按钮、也不能改尺寸。
 *
 * 面板顶部那枚大一点的图标也复用同一段 path，避免两处各画一个哑铃、慢慢画歪。
 */
import React from 'react'

/** 哑铃：两端各两道竖线当配重，中间一根横杠。 */
const DUMBBELL = 'M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11'

export interface PanelIconProps {
  /** 官方传入：侧栏展开 16，收起 18。 */
  size?: number
  active?: boolean
}

export function PanelIcon(props: PanelIconProps) {
  const size = props.size || 16
  return React.createElement(
    'svg',
    {
      className: 'kf-entry',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      focusable: 'false',
      'aria-hidden': 'true',
    },
    React.createElement('path', { d: DUMBBELL }),
  )
}

/** 面板顶部/关于弹窗里的图标：同一个哑铃，尺寸由调用方给。 */
export function DumbbellIcon(props: { size?: number }) {
  const size = props.size || 18
  return React.createElement(
    'svg',
    {
      className: 'kf-logo-svg',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      focusable: 'false',
      'aria-hidden': 'true',
    },
    React.createElement('path', { d: DUMBBELL }),
  )
}
