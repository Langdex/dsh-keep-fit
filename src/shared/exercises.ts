import type { Exercise } from './types'

/** 支持的训练项目：新增一种运动只需要在这里加一行。 */
export const EXERCISES: Exercise[] = [
  { id: 'pushup', name: '俯卧撑', label: '俯卧撑', unit: 'reps', timed: false },
  { id: 'squat', name: '深蹲', label: '深蹲', unit: 'reps', timed: false },
  { id: 'plank', name: '平板支撑', label: '平板支撑', unit: 'seconds', timed: true },
  { id: 'dumbbell', name: '哑铃', label: '哑铃', unit: 'reps', timed: false },
  { id: 'situp', name: '仰卧起坐', label: '仰卧起坐', unit: 'reps', timed: false },
]

export const EXERCISE_MAP: Map<string, Exercise> = new Map(EXERCISES.map((item) => [item.id, item]))

export const EXERCISE_IDS: string[] = EXERCISES.map((item) => item.id)

/** 训练感受的固定选项（自由输入也允许） */
export const FEELINGS: string[] = ['轻松', '正常', '吃力', '力竭']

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
