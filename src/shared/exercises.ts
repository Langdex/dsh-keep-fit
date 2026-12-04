import type { Exercise } from './types'
import { EXERCISE_NAMES, FEELING_NAMES } from './i18n'

/**
 * 支持的训练项目：新增一种运动只需要在这里加一行。
 *
 * 这里只放配置（id / 单位 / 是否计时），显示名放在 i18n.ts 的 `EXERCISE_NAMES` 里——
 * 名字是文案，要能跟着界面语言变，放这里就成了漏翻的硬编码。
 */
function entry(id: string, unit: 'reps' | 'seconds'): Exercise {
  const name = EXERCISE_NAMES[id] || id
  return { id, name, label: name, unit, timed: unit === 'seconds' }
}

export const EXERCISES: Exercise[] = [
  entry('pushup', 'reps'),
  entry('squat', 'reps'),
  entry('plank', 'seconds'),
  entry('dumbbell', 'reps'),
  entry('situp', 'reps'),
]

export const EXERCISE_MAP: Map<string, Exercise> = new Map(EXERCISES.map((item) => [item.id, item]))

export const EXERCISE_IDS: string[] = EXERCISES.map((item) => item.id)

/** 训练感受的固定选项（自由输入也允许）；原文与英文词条都在 i18n.ts。 */
export const FEELINGS: string[] = [...FEELING_NAMES]

/** 休息默认 120 秒 */
export const REST_DEFAULT = 120

/** 面板在布局里的唯一键 */
export const PANEL_ID = 'dsh-keep-fit'

/** 文案命名空间 */
export const NS = 'dsh-keep-fit'

export function isTimed(exerciseId: string): boolean {
  return EXERCISE_MAP.get(exerciseId)?.timed === true
}

export function exerciseLabel(exerciseId: string): string {
  return EXERCISE_MAP.get(exerciseId)?.name || exerciseId
}
