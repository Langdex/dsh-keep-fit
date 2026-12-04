/**
 * 文案与语言：**Host 与 Client 同一份实现**。
 *
 * 设计取舍——用「中文原文当 key」，而不是 `today.title` 这类抽象键：
 * - 视图里读到的是 `t('今日计划')`，改文案时不用两头对表；
 * - 漏翻不会崩，只会回落到中文（英文界面里偶尔冒一句中文，比白屏好排查）；
 * - 词条带参数，中英文各自整条写死（`{n} 组` / `{n} sets`），不拼单词，
 *   否则复数、语序一改就碎。
 *
 * 新增文案的规矩：写中文 → 在 `EN` 里补一条同 key 的英文；`tools/i18n-check.mjs`
 * 会把「源码里出现但 EN 里没有」的中文一条条列出来。
 *
 * 注意：**所有 key 都用引号包起来**。中文标点（（）「」× · ≈ ＋ ：、）不是合法标识符字符，
 * 不加引号 tsc 会报 TS1127 Invalid character。
 */

export type Locale = 'zh-CN' | 'en'

/** 插件的语言偏好：空字符串 = 跟随平台语言。 */
export type LocalePreference = '' | Locale

export const LOCALES: Locale[] = ['zh-CN', 'en']

export const DEFAULT_LOCALE: Locale = 'zh-CN'

/** 语言名（切换按钮的提示里用）。 */
export const LOCALE_LABELS: Record<Locale, string> = {
  'zh-CN': '中文',
  en: 'English',
}

/**
 * 内置训练项目的显示名（id → 中文原文）。
 *
 * 中文名放在这里而不是 exercises.ts，是因为它同时是英文词条（见下面的 EN 表）的 key：
 * 名字属于文案，配置（id / 单位 / 是否计时）属于 exercises.ts，两边分开就不会漏翻。
 */
export const EXERCISE_NAMES: Record<string, string> = {
  pushup: '俯卧撑',
  squat: '深蹲',
  plank: '平板支撑',
  dumbbell: '哑铃',
  situp: '仰卧起坐',
}

/** 训练感受的固定选项（中文原值，也是存盘口径）。 */
export const FEELING_NAMES: string[] = ['轻松', '正常', '吃力', '力竭']

/**
 * 英文词条。key 就是源码里写的中文原文，value 是英文。
 * 参数用 `{name}`，由 `tr()` 替换。
 */
const EN: Record<string, string> = {
  // 通用
  '关闭': 'Close',
  '已保存': 'Saved',
  '保存': 'Save',
  '取消': 'Cancel',
  '删除': 'Delete',
  '编辑': 'Edit',
  '确定': 'OK',
  '返回': 'Back',
  '刷新': 'Refresh',
  '复制': 'Copy',
  '已复制到剪贴板': 'Copied to clipboard',
  '示例数据': 'Sample data',

  // 插件与语言
  '健身打卡': 'Keep Fit',
  '切换界面语言': 'Switch language',
  '跟随系统语言': 'Follow system language',

  // 面板外壳
  '今日计划': 'Today',
  '计划模板': 'Templates',
  '统计': 'Stats',
  '历史': 'History',
  '记录今天的训练，打卡后进历史与统计': 'Log today’s training — check-ins feed History and Stats',
  '加载失败：{msg}': 'Failed to load: {msg}',
  '正在加载数据…': 'Loading data…',

  // 顶部信息条
  '查看插件详情': 'Plugin details',
  '关于': 'About',
  '插件详情': 'Plugin details',
  '检查更新': 'Check for updates',
  '打开 GitHub 仓库': 'Open the GitHub repository',
  '检查更新失败：{msg}': 'Update check failed: {msg}',
  '仓库还没有发布版本（没有 tag）': 'No published release yet (no tags)',
  '发现新版本 v{latest}（当前 v{current}）· 去 Releases 下载': 'New version v{latest} is available (current v{current}) · download from Releases',
  '已是最新版本 v{current}': 'You are on the latest version v{current}',
  '打开 Releases': 'Open Releases',
  '包名': 'Package',
  'GitHub 仓库': 'GitHub repository',
  '版本': 'Version',
  '许可': 'License',
  '作者': 'Author',
  '数据目录': 'Data directory',

  // 训练项目与感受
  '俯卧撑': 'Push-up',
  '深蹲': 'Squat',
  '平板支撑': 'Plank',
  '哑铃': 'Dumbbell',
  '仰卧起坐': 'Sit-up',
  '轻松': 'Easy',
  '正常': 'Normal',
  '吃力': 'Hard',
  '力竭': 'Maxed out',
  // 单位
  '个': 'reps',
  '组': 'sets',
  '秒': 'sec',
  '分钟': 'min',
  '次': 'times',

  // 今日计划 / 编辑行
  '数据接口未就绪': 'Data interface not ready',
  '计划不存在': 'Plan not found',
  '今日训练': 'Today’s workout',
  '未命名模板': 'Untitled template',
  '训练': 'Workout',
  '名称': 'Name',
  '例如：晨练、胸腿日': 'e.g. morning session, chest & legs',
  '已保存「{name}」': 'Saved 「{name}」',
  '已删除「{name}」，连它的 1 条打卡记录一起清掉': 'Deleted 「{name}」 together with its 1 check-in record',
  '已删除该计划': 'Plan deleted',
  '已套用模板「{name}」，确认后点保存': 'Applied template 「{name}」 — review and save',
  '今天（{date}）': 'Today ({date})',
  '共 {n} 条': '{n} in total',
  '今天还没有训练计划，先在下面新建一条': 'No plan for today yet — create one below',
  '未命名训练': 'Untitled workout',
  '计时项目（平板支撑）按 10 秒 ≈ 1 个当量折算': 'Timed exercises (plank) count 10 s ≈ 1 rep',
  '{n} 个当量': '{n} volume',
  '约 {n} 个当量': 'about {n} volume',
  '已撤销打卡': 'Check-in undone',
  '已完成「{name}」，已打卡': '「{name}」 completed — checked in',
  '编辑训练计划': 'Edit workout plan',
  '新建训练计划': 'New workout plan',
  '可从模板套用：': 'Templates available: ',
  '＋ 添加训练项目': '+ Add exercise',
  '保存修改': 'Save changes',
  '保存计划': 'Save plan',
  '取消编辑': 'Cancel',
  '套用「{name}」': 'Apply 「{name}」',
  '持续时间（秒）': 'Duration (s)',
  '次数（个）': 'Reps',
  '休息（秒）': 'Rest (s)',
  '训练感受': 'How it felt',
  '删除这一项': 'Remove this exercise',
  '{reps} 个 × {sets} 组': '{reps} reps × {sets} sets',
  '{duration} 秒 × {sets} 组': '{duration} s × {sets} sets',
  '{name} {summary} · 休息 {sec}s · {feeling}': '{name} {summary} · rest {sec}s · {feeling}',

  // 统计
  '按日': 'Day',
  '按周': 'Week',
  '按月': 'Month',
  '按日期': 'By date',
  '按训练项目': 'By exercise',
  '统计基准日': 'As of',
  '回到今天': 'Back to today',
  '导出 Markdown 报告，可以直接贴进笔记或聊天': 'Export a Markdown report you can paste into notes or chat',
  '导出 Markdown': 'Export Markdown',
  '导出并保存到数据目录的 reports 文件夹': 'Also write it into the reports folder under the data directory',
  '导出并保存到数据目录': 'Export and save to data dir',
  '{from} ~ {to} · 共 {n} 天 · 打卡 {m} 次': '{from} ~ {to} · {n} days · {m} check-ins',
  '总当量': 'Volume',
  '总组数': 'Sets',
  '训练项目': 'Exercises',
  '项': 'items',
  '每日当量': 'Volume per day',
  '这段时间没有训练记录': 'No records in this period',
  '按训练项目的当量': 'Volume by exercise',
  '{date}：{n} 个当量 / {m} 组': '{date}: {n} volume / {m} sets',
  '{name}：{n} 个当量 / {m} 组 / {k} 次': '{name}: {n} volume / {m} sets / {k} times',
  '次数': 'Count',
  '当量': 'Volume',
  '导出接口未就绪': 'Export is not available',
  '导出内容为空': 'The export is empty',
  '已导出并保存到 {path}': 'Exported and saved to {path}',
  '已导出 {name}': 'Exported {name}',
  '数据目录/reports': 'data dir/reports',

  // 历史
  '训练历史 （{n}）': 'Training history ({n})',
  '打开文件': 'Open file',
  '在文件管理器中定位 dsh-keep-fit.json': 'Reveal dsh-keep-fit.json in the file manager',
  '删除历史': 'Delete history',
  '确认清空': 'Confirm clearing',
  '将删除所有历史训练记录（包括已打卡和未打卡的计划记录），统计数字会同步归零；计划模板不受影响。': 'This deletes every training record (checked in or not) and resets the stats to zero. Plan templates are not affected.',
  '还没有训练记录，去「今日计划」打卡一次看看': 'No records yet — check in once from Today',
  '打卡时间 {time}': 'Checked in {time}',
  '合计约 {n} 个当量': 'about {n} volume in total',
  '已清空历史记录': 'History cleared',
  '历史记录和统计已经一起清空': 'History and stats were cleared together',
  '已在文件管理器中打开所在目录并选中 dsh-keep-fit.json：{path}': 'Opened the folder and selected dsh-keep-fit.json: {path}',
  '打开文件失败：{msg}': 'Failed to open the file: {msg}',
  '没能启动文件管理器': 'Could not start the file manager',

  // 打卡状态
  '打卡': 'Check in',
  '撤销打卡': 'Undo check-in',
  '已打卡': 'Checked in',
  '未打卡': 'Not checked in',
  '还没有今天的计划': 'No plan for today yet',
  '还没有添加任何训练项目': 'No exercises added yet',

  // 模板页与编辑行补充
  '项目': 'Exercise',
  '组数': 'Sets',
  '模板需要一个名字': 'A template needs a name',
  '已保存模板「{name}」': 'Saved template "{name}"',
  '已有模板（{n}）': 'Saved templates ({n})',
  '还没有模板，把常用组合存下来，之后一点就能套用': 'No templates yet. Save a common combination and apply it later in one click.',
  '已删除该模板': 'Template deleted',
  '编辑模板': 'Edit template',
  '新建模板': 'New template',
  '例如：晨练三件套': 'e.g. Morning three',
  '保存模板': 'Save template',

  // 导出报告（宿主侧，键里带参数，跟界面文案分开写）
  '{name} {duration} 秒 × {sets} 组': '{name} {duration}s × {sets} sets',
  '{name} {reps} 个 × {sets} 组': '{name} {reps} reps × {sets} sets',
  '# 健身打卡统计（{scope}）': '# Keep Fit stats ({scope})',
  '> 生成时间：{time}（UTC+8）': '> Generated at {time} (UTC+8)',
  '- 区间：{from} ~ {to}': '- Range: {from} ~ {to}',
  '- 打卡天数：{n}': '- Check-in days: {n}',
  '- 训练当量合计：{n}': '- Total volume: {n}',
  '- 总组数：{n}': '- Total sets: {n}',
  '_这个区间还没有打卡记录。_': '_No check-ins in this range yet._',
  '| 训练项目 | 次数 | 组数 | 训练当量 |': '| Exercise | Times | Sets | Volume |',
  '| --- | --- | --- | --- |': '| --- | --- | --- | --- |',
  '## 按训练项目': '## By exercise',
  '## 按日明细': '## Daily detail',
  '| 日期 | 训练当量 | 组数 | 感受 |': '| Date | Volume | Sets | Feeling |',
  '、': ', ',
  '## 打卡记录': '## Check-ins',
  '- {item} · 休息 {rest} 秒{feeling}': '- {item} · rest {rest}s{feeling}',
  '由 dsh-keep-fit 插件生成。': 'Generated by the dsh-keep-fit plugin.',
  // package.json 的 description（「关于」弹窗里显示，两处清单保持同一句）
  '健身打卡：每日训练计划、模板复用、日/周/月与训练项目统计，支持导出 Markdown。':
    'Keep Fit: daily workout plans, reusable templates, day/week/month and per-exercise stats, with Markdown export.',

  // 检查更新的宿主侧提示
  '没有配置仓库地址': 'No repository configured',
  '仓库不存在或还是私有的': 'Repository not found or still private',
  'GitHub 接口限流了，过一会儿再试': 'GitHub API rate limit hit, try again later',
  'GitHub 返回 HTTP {status}': 'GitHub responded HTTP {status}',
  '连 GitHub 超时了': 'GitHub request timed out',
}

/**
 * 统计口径的显示名（按日 / 按周 / 按月 / 按训练项目）。
 *
 * 文案放在这里，routes.ts 里就只剩调用：导出文件名与报告标题都要跟着界面语言走。
 */
export function scopeLabel(locale: Locale, scope: string, byExercise: boolean): string {
  if (byExercise) return tr(locale, '按训练项目')
  if (scope === 'week') return tr(locale, '按周')
  if (scope === 'month') return tr(locale, '按月')
  return tr(locale, '按日')
}

/** 把任意来源的语言标识收敛成我们支持的两种。 */
export function resolveLocale(raw: unknown): Locale {
  const value = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase()
  if (!value) return DEFAULT_LOCALE
  if (value.startsWith('en')) return 'en'
  if (value.startsWith('zh')) return 'zh-CN'
  return DEFAULT_LOCALE
}

/** 是不是我们支持的两种语言之一（存盘前用它校验）。 */
export function isLocale(raw: unknown): raw is Locale {
  return raw === 'zh-CN' || raw === 'en'
}

/** 归一存盘的语言偏好：只有明确选过的才留下，其余一律回到「跟随平台」。 */
export function normalizePreference(raw: unknown): LocalePreference {
  return isLocale(raw) ? raw : ''
}

/**
 * 取一条文案。`locale` 为 en 时查英文表，查不到就回中文原文。
 * 参数替换支持 `{name}`；不传参数时原样返回（也避免把 `{` 当模板误替换）。
 */
export function tr(locale: Locale, text: string, params?: Record<string, string | number>): string {
  const template = locale === 'en' ? EN[text] || text : text
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match))
}

/** 另一种语言（切换按钮用）。 */
export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'zh-CN' : 'en'
}

/** 自检用：英文表的全部 key（tools/i18n-check.mjs 比对「源码里有、表里没有」）。 */
export function englishKeys(): string[] {
  return Object.keys(EN)
}
