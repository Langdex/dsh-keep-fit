/**
 * 文案自检：源码里出现的每一条中文文案，中英词典里都得有对应条目。
 *
 * 背景：界面文案用「中文原文当 key」的 gettext 式词条，缺条目时 `tr()` 会安静地回落中文——
 * 英文界面因此会混着中文，肉眼很难第一时间发现。这个脚本把「漏翻」变成构建期错误。
 *
 * 做法：用 esbuild 把 src/shared/i18n.ts 打成临时 ESM 模块，取 `englishKeys()`，
 * 再扫 src/ 下所有 .ts 里 `t('…')` / `tText('…')` / `tr(…, '…')` 的中文字面量做差集。
 * 渲染时不依赖 React，也不需要跑构建产物。
 */
import { buildSync } from 'esbuild'
import { readFileSync, readdirSync, statSync, rmSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const tmpDir = join(root, '.tmp-i18n')
const bundle = join(tmpDir, 'i18n.mjs')

mkdirSync(tmpDir, { recursive: true })
buildSync({
  entryPoints: [join(root, 'src/shared/i18n.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: bundle,
  logLevel: 'silent',
})

const mod = await import(pathToFileURL(bundle).href + '?t=' + Date.now())
const known = new Set(mod.englishKeys())

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (path.endsWith('.ts') && !path.endsWith('shared/i18n.ts')) files.push(path)
  }
}
walk(join(root, 'src'))

const CJK = /[\u4e00-\u9fa5]/
const callPattern = /\b(?:t|tText|tr)\(\s*'((?:[^'\\]|\\.)*)'/g
const used = new Map()
for (const file of files) {
  const source = readFileSync(file, 'utf8')
  let match
  callPattern.lastIndex = 0
  while ((match = callPattern.exec(source))) {
    if (!CJK.test(match[1])) continue
    if (!used.has(match[1])) used.set(match[1], file.replace(root, ''))
  }
}

const missing = [...used.entries()].filter(([key]) => !known.has(key))

const checks = []
const check = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: detail || '' })

check('中英词典可加载', known.size > 0, `${known.size} 条英文词条`)
check('源码文案没有漏翻', missing.length === 0, missing.length ? missing.map(([key, file]) => `${key} ← ${file}`).join(' | ') : `${used.size} 条中文文案全部有条目`)
check('英文词典能翻出标题', mod.tr('en', '健身打卡') === 'Keep Fit', `健身打卡 → ${mod.tr('en', '健身打卡')}`)
check('中文词典不翻译原文', mod.tr('zh-CN', '健身打卡') === '健身打卡', mod.tr('zh-CN', '健身打卡'))
check('缺条目时回落到中文', mod.tr('en', '这条故意不存在') === '这条故意不存在', mod.tr('en', '这条故意不存在'))
check('插值生效', mod.tr('en', '已有模板（{n}）', { n: 3 }) === 'Saved templates (3)', mod.tr('en', '已有模板（{n}）', { n: 3 }))
check('语言标识可归一', mod.resolveLocale('en-US') === 'en' && mod.resolveLocale('zh-Hans') === 'zh-CN' && mod.resolveLocale('fr') === 'zh-CN', `${mod.resolveLocale('en-US')} / ${mod.resolveLocale('zh-Hans')} / ${mod.resolveLocale('fr')}`)
check('偏好归一保留空串', mod.normalizePreference('') === '' && mod.normalizePreference('en') === 'en' && mod.normalizePreference('xx') === '', '空串表示跟随平台')

// ---------- 硬编码中文：数据与路由层不该再写死中文 ----------
// exercises.ts 只放配置（显示名在 i18n.ts 的 EXERCISE_NAMES），normalize.ts 的默认名留空，
// routes.ts 的提示文案一律走 tr()。这三处一旦写死中文，英文界面就会漏出中文。
const CJK_TEXT = /[\u4e00-\u9fa5]/
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
const stripLocalized = (source) =>
  source.replace(/\b(?:tr|t|tText)\(\s*(?:[A-Za-z_$][\w$]*\s*,\s*)?'(?:[^'\\]|\\.)*'/g, '')
const hardcodedFiles = ['src/shared/exercises.ts', 'src/shared/normalize.ts', 'src/host/routes.ts']
const hardcoded = []
for (const relative of hardcodedFiles) {
  const source = readFileSync(join(root, relative), 'utf8')
  const leftovers = stripLocalized(stripComments(source)).match(/[\u4e00-\u9fa5]+/g)
  if (leftovers) hardcoded.push(relative.replace('src/', '') + ': ' + leftovers.join(' / '))
}
check(
  '数据与路由层没有写死中文',
  hardcoded.length === 0,
  hardcoded.length ? hardcoded.join(' | ') : hardcodedFiles.map((item) => item.replace('src/', '')).join(' / ') + ' 全部走词条',
)

rmSync(tmpDir, { recursive: true, force: true })

let failed = 0
for (const item of checks) {
  console.log(`${item.ok ? 'ok  ' : 'FAIL'} ${item.name}${item.detail ? ' — ' + item.detail : ''}`)
  if (!item.ok) failed += 1
}
console.log('')
console.log(`${checks.length - failed}/${checks.length} 项通过`)
if (failed) process.exit(1)
