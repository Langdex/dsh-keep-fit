#!/usr/bin/env node
/**
 * 发版前的清单体检：版本号有没有对上、CHANGELOG 有没有写、tag 是不是已经占用了。
 *
 * 两种模式：
 * - 平时（build.bat 里跑）：只对「明显错了」的东西报警（两处版本号不一致、包名不一致、
 *   engines 不一致、peer 范围匹配不到），CHANGELOG / tag 这类「发版那一步才需要」的
 *   检查只提示不失败，免得开发中途天天被红字烦。
 * - `node tools/release-check.mjs --release`：发版时用，CHANGELOG 条目与 tag 都必须就位。
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const strict = process.argv.includes('--release')

let failed = 0
let passed = 0
const check = (name, ok, detail) => {
  if (ok) {
    passed += 1
    console.log('ok   ' + name + (detail ? ' — ' + detail : ''))
  } else {
    failed += 1
    console.log('FAIL ' + name + (detail ? ' — ' + detail : ''))
  }
}
const note = (text) => console.log('note ' + text)

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const packageJson = readJson(join(root, 'package.json'))
const publishJson = readJson(join(root, 'scripts', 'package.json'))

// ---------- 版本号 / 包名 / engines ----------
check(
  '根清单与发布清单版本号一致',
  packageJson.version === publishJson.version,
  '根 ' + packageJson.version + ' / 发布 ' + publishJson.version,
)
check(
  '根清单与发布清单包名一致',
  packageJson.name === publishJson.name,
  String(publishJson.name),
)
check(
  'engines.dsh 两处一致',
  JSON.stringify(packageJson.engines || null) === JSON.stringify(publishJson.engines || null),
  JSON.stringify(publishJson.engines || null),
)

// ---------- peer 范围能不能匹配真实存在的布局包版本 ----------
// semver 的预发布规则：版本号带 -rc/-alpha 时，只有「同一 major.minor.patch 且自身带
// 预发布标签的比较符」才放行。>=0.2.1-rc.1 这种下界会把 0.2.1-alpha.2 排除掉，
// 所以下界一律用 -0。这里用最小实现复核，避免每次发版都靠记忆。
const parseVersion = (text) => {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(text).trim())
  if (!match) return null
  return { major: +match[1], minor: +match[2], patch: +match[3], pre: match[4] || '' }
}
const compareVersion = (a, b) => {
  if (a.major !== b.major) return a.major - b.major
  if (a.minor !== b.minor) return a.minor - b.minor
  if (a.patch !== b.patch) return a.patch - b.patch
  if (a.pre === b.pre) return 0
  if (!a.pre) return 1
  if (!b.pre) return -1
  const left = a.pre.split('.')
  const right = b.pre.split('.')
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const x = left[i]
    const y = right[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    const nx = /^\d+$/.test(x)
    const ny = /^\d+$/.test(y)
    if (nx && ny) return Number(x) - Number(y)
    if (nx) return -1
    if (ny) return 1
    return x < y ? -1 : 1
  }
  return 0
}
const satisfies = (version, range) =>
  String(range)
    .split('||')
    .map((branch) => branch.trim())
    .some((branch) => {
      const comparators = branch.match(/(?:>=|<=|>|<|=)?\s*v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?/g) || []
      if (comparators.length === 0) return false
      const target = parseVersion(version)
      // 预发布放行规则：任一比较符与目标同 major.minor.patch 且自身带预发布标签
      const allowPre =
        !target.pre ||
        comparators.some((raw) => {
          const item = parseVersion(raw.replace(/^(>=|<=|>|<|=)\s*/, ''))
          return (
            item &&
            item.pre &&
            item.major === target.major &&
            item.minor === target.minor &&
            item.patch === target.patch
          )
        })
      if (!allowPre) return false
      return comparators.every((raw) => {
        const operator = (raw.match(/^(>=|<=|>|<|=)/) || ['='])[0]
        const item = parseVersion(raw.replace(/^(>=|<=|>|<|=)\s*/, ''))
        if (!item) return false
        const order = compareVersion(target, item)
        if (operator === '>=') return order >= 0
        if (operator === '>') return order > 0
        if (operator === '<=') return order <= 0
        if (operator === '<') return order < 0
        return order === 0
      })
    })

const peerRange = (publishJson.peerDependencies || {})['@deepseek-ai/dsh-client-ui-layout'] || ''
const mustMatch = ['0.2.0-rc.1', '0.2.1-alpha.2', '0.2.2-rc.5', '0.2.2', '0.2.3']
const mustNotMatch = ['0.1.9', '0.3.0', '1.0.0']
const missed = mustMatch.filter((version) => !satisfies(version, peerRange))
const wrong = mustNotMatch.filter((version) => satisfies(version, peerRange))
check(
  'peer 范围覆盖 0.2.0~0.2.3（含预发布）',
  peerRange !== '' && missed.length === 0 && wrong.length === 0,
  missed.length || wrong.length
    ? '漏 ' + missed.join(',') + ' 误匹配 ' + wrong.join(',')
    : peerRange,
)
// 自检这个最小 semver 实现本身没写反：>=0.2.0-0 <0.2.1 必须放行 rc 但拦住 0.2.1
check(
  'peer 语义自检（预发布只在同 major.minor.patch 放行）',
  satisfies('0.2.0-rc.1', '>=0.2.0-0 <0.2.1') &&
    !satisfies('0.2.1', '>=0.2.0-0 <0.2.1') &&
    !satisfies('0.2.2-rc.5', '>=0.2.1-rc.1 <0.2.2'),
)

// ---------- 发布清单的关键文件 ----------
const files = publishJson.files || []
check(
  '发布清单包含 index.js 与 client.js',
  files.includes('index.js') && files.includes('client.js'),
  files.join(','),
)
check(
  '发布清单包含插件补丁与语言包',
  files.includes('cordis.patch.yml') && files.some((item) => item.startsWith('locale')),
  files.join(','),
)

// ---------- CHANGELOG / tag（发版那一步才必须） ----------
let changelog = ''
try {
  changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8')
} catch {
  changelog = ''
}
const hasEntry = new RegExp('^## \\[' + publishJson.version.replace(/\./g, '\\.') + '\\]', 'm').test(changelog)
if (strict) {
  check('CHANGELOG 有 ' + publishJson.version + ' 的条目', hasEntry, hasEntry ? '已写' : '还是「未发布」')
} else if (!hasEntry) {
  note('CHANGELOG 还没有 ' + publishJson.version + ' 的条目（发版时补）')
}

// 在 GitHub Actions 里跑时，触发本次运行的就是那个 tag：用它能挡住
// 「版本号写成 1.2.0、tag 却打成 v1.2.1」这种只有推上去才发现的错误。
const refName = process.env.GITHUB_REF_NAME || ''
if (strict && /^v\d/.test(refName)) {
  check('tag 与版本号一致', refName === 'v' + publishJson.version, refName + ' vs v' + publishJson.version)
}

let tagExists = false
let tagChecked = false
let tagOnHead = false
try {
  execFileSync('git', ['rev-parse', '--git-dir'], { cwd: root, stdio: 'ignore' })
  tagChecked = true
  const tagCommit = execFileSync(
    'git',
    ['rev-parse', '-q', '--verify', 'refs/tags/v' + publishJson.version + '^{}'],
    { cwd: root, encoding: 'utf8' },
  ).trim()
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  tagExists = true
  tagOnHead = tagCommit === head
} catch {
  tagExists = false
}
// 发版之后再跑严格模式，tag 当然已经存在——只要它正指着 HEAD，就说明这是「刚发完」，
// 不是「版本号撞车」，不该报失败。
if (strict && tagExists && tagOnHead) {
  note('tag v' + publishJson.version + ' 已打好并指向当前提交（本次刚发布）')
} else if (strict) {
  check('tag v' + publishJson.version + ' 尚未占用', tagChecked && !tagExists, tagExists ? '已存在' : '可打')
} else if (tagExists) {
  note('tag v' + publishJson.version + ' 已存在（说明这个版本已经发过）')
}

console.log('')
console.log('release-check: ' + passed + '/' + (passed + failed) + ' 通过')
if (failed > 0) process.exit(1)
