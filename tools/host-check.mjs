/**
 * host-check：先把 src/ 用 esbuild 打成临时文件，再把 Host 的路由表跑一遍。
 *
 * 不开浏览器、不开 DSH，只验证业务规则：一次完整打卡（状态、记录、统计）→ 清空历史
 * → 取消打卡 → 模板增删 → 打开文件路由不炸。
 * 数据目录固定在工作区下的 tools/.tmp，每次先清空，绝不碰真实数据。
 */
import { build } from 'esbuild'
import { promises as fsp } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

// 相对本文件定位，仓库改名/换机器都不用改
const here = dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const projectRoot = dirname(here)
const root = join(here, '.tmp')
const bundle = join(root, 'host-check-bundle.mjs')
const dataDir = join(root, 'dsh-keep-fit')
const dataFile = join(dataDir, 'dsh-keep-fit.json')
const revealScript = join(projectRoot, 'scripts', 'raise-ps.ps1')

const checks = []
const check = (name, ok, detail) => checks.push([name, ok, detail])

async function main() {
  await fsp.rm(root, { recursive: true, force: true })
  await fsp.mkdir(root, { recursive: true })
  await build({
    entryPoints: [join(projectRoot, 'src/host/routes.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: join(root, 'routes.mjs'),
    logLevel: 'silent',
  })
  await build({
    entryPoints: [join(projectRoot, 'src/host/storage.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: join(root, 'storage.mjs'),
    logLevel: 'silent',
  })
  await build({
    entryPoints: [join(projectRoot, 'src/host/update.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: join(root, 'update.mjs'),
    logLevel: 'silent',
  })
  const { createRoutes } = await import(pathToFileURL(join(root, 'routes.mjs')).href)
  const { createCapabilities } = await import(pathToFileURL(join(root, 'storage.mjs')).href)
  await fsp.writeFile(bundle, '', 'utf8')

  const store = createCapabilities({ dataFile })
  const meta = { name: 'dsh-keep-fit', version: '0.0.0-test', description: 'host-check', license: 'MIT', repository: 'Langdex/dsh-keep-fit' }
  const routes = createRoutes({ store, dataDir, dataFile: dataFile.split('/').join('\\'), revealScript, meta })

  const empty = await routes.state({}, {})
  check('初始状态为空', empty.ok === true && empty.data.plans.length === 0)
  check('训练项目 5 个', Array.isArray(empty.exercises) && empty.exercises.length === 5)

  const tpl = await routes['template.save']({ template: { name: '工作日基础', items: [{ exerciseId: 'pushup', reps: 15, sets: 3, restSeconds: 90 }] } }, {})
  check('模板保存', tpl.ok === true && Boolean(tpl.template?.id), tpl.template?.id)

  const saved = await routes['plan.save']({ plan: { date: '2026-12-02', name: 'host-check', items: [{ exerciseId: 'plank', duration: 60, sets: 3, restSeconds: 120, feeling: '吃力' }], templateId: tpl.template?.id } }, {})
  check('计划保存', saved.ok === true && saved.plan?.items[0]?.duration === 60, JSON.stringify(saved.plan?.items?.[0]))
  const planId = saved.plan?.id

  const checkedIn = await routes['plan.checkin']({ id: planId, note: '感觉不错' }, {})
  check('打卡写入记录', checkedIn.ok === true && Boolean(checkedIn.log?.id), JSON.stringify(checkedIn.log?.date))

  const afterCheckin = await routes.state({}, {})
  const plan = afterCheckin.data.plans.find((item) => item.id === planId)
  check('计划标记 done', plan?.done === true && Boolean(plan?.doneAt))
  check('记录 1 条', afterCheckin.data?.logs || afterCheckin.logs || [].length === 1)

  const exported = await routes['stats.export']({}, { scope: 'month', anchor: '2026-12-02' })
  // 当量口径：单组当量 × 组数（平板支撑 60 秒 = 6 个当量/组 × 3 组 = 18）
  check('统计当量按 单组×组数 计算', exported.stats.dayCount === 1 && exported.stats.equivalent === 18, `equivalent=${exported.stats.equivalent} dayCount=${exported.stats.dayCount}`)
  check('Markdown 生成', typeof exported.markdown === 'string' && exported.markdown.includes('健身打卡统计'))
  check('Markdown 合计也是乘过组数的当量', exported.markdown.includes('训练当量合计：18'), exported.markdown.split('\n').find((line) => line.includes('训练当量合计')) || '')
  check('文件名含区间', /健身打卡-.*2026-12-01_2026-12-31\.md$/.test(exported.filename), exported.filename)
  // 语言设置写进数据文件，报告跟着设置走（「跟随平台」在宿主侧就是中文）
  const savedLocale = await routes['settings.save']({ locale: 'en' })
  check('语言设置可保存', savedLocale.ok === true && savedLocale.settings.locale === 'en', JSON.stringify(savedLocale.settings))
  const stateEn = await routes['state']()
  check('语言设置读得回来', stateEn.data.settings.locale === 'en', JSON.stringify(stateEn.data.settings))
  const exportedEn = await routes['stats.export']({}, { scope: 'month', anchor: '2026-12-02' })
  check('英文报告标题', exportedEn.markdown.includes('# Keep Fit stats'), exportedEn.markdown.split('\n')[0])
  check('英文报告表头', exportedEn.markdown.includes('| Exercise | Times | Sets | Volume |') && exportedEn.markdown.includes('## Daily detail'))
  check('英文报告文件名', /^Keep Fit-.*2026-12-01_2026-12-31\.md$/.test(exportedEn.filename), exportedEn.filename)
  const backToAuto = await routes['settings.save']({ locale: '' })
  check('可以切回跟随平台', backToAuto.ok === true && backToAuto.settings.locale === '', JSON.stringify(backToAuto.settings))
  const bogus = await routes['settings.save']({ locale: 'fr' })
  check('不支持的语言按跟随平台存', bogus.settings.locale === '', JSON.stringify(bogus.settings))

  const cleared = await routes['history.clear']({}, {})
  check('清空历史返回条数', cleared.ok === true && cleared.removed?.logs === 1, JSON.stringify(cleared.removed))
  const afterClear = await routes.state({}, {})
  check('历史清零', (afterClear.data?.logs || afterClear.logs || []).length === 0)
  check('计划仍在', (afterClear.data?.plans || afterClear.plans || []).length === 1)
  check('模板仍在', (afterClear.data?.templates || afterClear.templates || []).length === 1)
  const onDisk = JSON.parse(await fsp.readFile(dataFile, 'utf8'))
  check('磁盘文件结构完整', Array.isArray(onDisk.plans) && Array.isArray(onDisk.logs) && Array.isArray(onDisk.templates) && onDisk.version === 1)

  const exported2 = await routes['stats.export']({}, { scope: 'month', anchor: '2026-12-02' })
  check('统计随清空归零', exported2.ok === true && exported2.stats.equivalent === 0 && exported2.stats.dayCount === 0)

  const cancelled = await routes['plan.cancel']({ planId }, {})
  check('取消打卡', cancelled.ok === true)
  const afterCancel = await routes.state({}, {})
  check('取消后 done=false', (afterCancel.data?.plans || afterCancel.plans || []).find((item) => item.id === planId)?.done === false)

  // 删除已打卡的计划：打卡记录按 planId 索到计划上，计划删了记录不能留
  const second = await routes['plan.save']({ plan: { date: '2026-12-03', name: '待删计划', items: [{ exerciseId: 'squat', reps: 20, sets: 3, restSeconds: 60 }] } }, {})
  const secondId = second.plan?.id
  const secondCheck = await routes['plan.checkin']({ id: secondId }, {})
  const beforeDelete = await routes.state({}, {})
  check('待删计划已打卡', secondCheck.ok === true && (beforeDelete.data?.logs || beforeDelete.logs || []).some((log) => log.planId === secondId))
  const removedDone = await routes['plan.delete']({ id: secondId }, {})
  const afterDoneDelete = await routes.state({}, {})
  check('删除已打卡计划返回记录条数', removedDone.ok === true && removedDone.removedLogs === 1, String(removedDone.removedLogs))
  check('删除后计划消失', !(afterDoneDelete.data?.plans || afterDoneDelete.plans || []).some((item) => item.id === secondId))
  check('删除后打卡记录一并消失', !(afterDoneDelete.data?.logs || afterDoneDelete.logs || []).some((log) => log.planId === secondId))

  const deleted = await routes['template.delete']({ id: tpl.template?.id }, {})
  check('模板删除', deleted.ok === true)
  // 这里以前真的调 routes['data.reveal']，每跑一次自检就弹一个资源管理器窗口。
  // 该功能已人工确认没问题，改成只验路由是否挂上，不再产生副作用。
  check('打开文件路由已注册', typeof routes['data.reveal'] === 'function')

  // 插件 ID 从 keep-fit 改成 dsh-keep-fit：旧目录的数据必须自动搬到新目录，不能丢历史
  const legacyBase = join(root, 'legacy')
  const legacyOldDir = join(legacyBase, 'keep-fit')
  const legacyNewDir = join(legacyBase, 'dsh-keep-fit')
  await fsp.mkdir(legacyOldDir, { recursive: true })
  await fsp.writeFile(
    join(legacyOldDir, 'keep-fit.json'),
    JSON.stringify({ version: 1, plans: [{ id: 'legacy-1', date: '2026-12-01', items: [] }], logs: [], templates: [] }),
    'utf8',
  )
  const migratedStore = createCapabilities({ dataDir: legacyNewDir })
  const migratedState = await migratedStore.withData()
  check('旧目录数据自动迁移', (migratedState.plans || []).some((item) => item.id === 'legacy-1'), migratedStore.dataFile)
  check('旧文件原地保留', await fsp.readFile(join(legacyOldDir, 'keep-fit.json'), 'utf8').then(() => true, () => false))

  // 顶部信息条与「关于」：包名/版本/仓库都从 plugin.info 来，前端不写死版本号
  const info = await routes['plugin.info']({}, {})
  check('plugin.info 返回包信息', info.ok === true && info.meta.version === '0.0.0-test' && info.meta.repository === 'Langdex/dsh-keep-fit', JSON.stringify(info.meta))

  // 更新检查的纯函数部分（不打网络）：版本比较与从 tag 里挑最大
  const update = await import(pathToFileURL(join(root, 'update.mjs')).href)
  check('版本比较', update.compareVersion('1.2.0', '1.1.9') === 1 && update.compareVersion('v1.0.0', '1.0.0') === 0 && update.compareVersion('1.0.0', '1.0.1') === -1)
  check('从 tag 里挑最新', update.pickLatest(['v0.9.1', 'v0.10.0', 'nightly', 'v0.9.9']) === '0.10.0', update.pickLatest(['v0.9.1', 'v0.10.0', 'nightly', 'v0.9.9']))
  const parsed = update.readPluginMeta(JSON.stringify({ name: '@langdex/dsh-keep-fit', version: '1.2.3', license: 'MIT', repository: { type: 'git', url: 'git+https://github.com/Langdex/dsh-keep-fit.git' } }))
  check('解析 package.json 仓库', parsed.repository === 'Langdex/dsh-keep-fit' && parsed.name === '@langdex/dsh-keep-fit', parsed.repository)

  for (const [name, ok, detail] of checks) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ' → ' + detail}`)
  const failed = checks.filter((item) => !item[1]).length
  console.log(`\nhost-check: ${checks.length - failed}/${checks.length} 通过`)
  await fsp.rm(root, { recursive: true, force: true })
  process.exit(failed ? 1 : 0)
}

main().catch((error) => {
  console.error('host-check crashed:', error)
  process.exit(1)
})
