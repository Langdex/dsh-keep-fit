# 更新日志

本文件记录 dsh-keep-fit（DSH 插件 ID：`@langdex/dsh-keep-fit`）的版本变更。
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)；首个公开版本为 `v1.0.0`。

## [未发布]

## [1.1.1] - 2026-12-04

### 变更

- 发版改由 GitHub Actions 完成：推送 `v*` 标签后自动完成 类型检查 → 构建 → 产物同步校验 → 发版体检 → 发布到 npm，本地不再执行 `npm publish`。
- 发布凭据改用 npm 的 Trusted Publishing（OIDC），仓库和 Secrets 里都不保存 npm token；产物带 provenance 证明，npm 包页面显示「Built and signed on GitHub Actions」。
- `tools/release-check.mjs` 在 CI 环境下（存在 `GITHUB_REF_NAME`）额外校验 tag 与 `package.json` 版本号一致，避免版本号与 tag 打岔。
- `docs/RELEASE.md` 新增第 7 节，记录自动发布的一次性配置、失败处理与本地手动回退流程。

## [1.1.0] - 2026-12-04

### 新增

- **中英文界面**：面板顶部信息条右侧加语言切换按钮，点一下立即生效，不需要刷新页面。
- 语言优先级：插件内设置 → 跟随平台界面语言 → 中文；选择存在数据文件的 `settings.locale`（空串表示跟随平台），新增 `settings.save` 接口。
- 新增 `src/shared/i18n.ts`（中英词条与纯函数）与 `src/client/i18n.ts`（当前语言、平台探测、`t()`/`tText()`），界面文案、训练项目名、训练感受与单位全部接入。
- 导出的 Markdown 报告跟随语言设置：标题、表头、条目与文件名都会翻译；英文界面导出为 `keep-fit-*.md`。
- 新增自检 `tools/i18n-check.mjs`：扫源码里的中文文案，断言词典没有漏翻，并验证插值、回落与语言归一。

### 安全

- `/dsh-keep-fit-api` 增加第二道门禁：浏览器发起的请求交给 DSH 连接层的 `ctx.connection.requestRejection`（Host/Origin 检查 + 浏览器令牌）判定，拒绝时回 401/403；连接层不可用（老版本 DSH）时自动回退到本机同源检查，`engines.dsh` 仍可标 `>=0.2.0`。
- 修掉同源门禁的一个真 bug：`isTrustedLocalRequest()` 返回 `{ ok, reason }`，原来直接取反判断（对象恒真），门禁其实从未生效；现在读 `.ok`，拒绝时把原因写进响应。
- 新增自检 `tools/gate-check.mjs`（20 项）：假请求头验证两道门禁的全部放行/拒绝分支，并断言路由里确实调用了连接层准入。

### 变更

- 侧栏入口与面板标题在英文界面显示 `Keep Fit`，`ctx.locale` 两种语言都登记，跟随平台时不会退回 namespace 名。
- 「检查更新」的错误提示（限流、超时、仓库不存在）也随语言设置变化。

### 说明

- 不兼容此前写的 `keep-fit.json`：新增了 `settings` 字段，旧文件会按「跟随平台」处理，其余字段照常归一化。

## [1.0.1] - 2026-12-03

### 变更

- 仓库根补齐 bundle 清单（`package.json` 的 `dsh.bundle` 与 `cordis.patch.yml`），插件市场可以识别本仓库，也支持直接从源码安装。
- 新增插件市场素材：`assets/icon-180.png`（180×180 PNG 图标）与 `screenshots.json`（4 张界面截图清单）。
- README 增加界面预览；npm 页面正文（`scripts/README.md`）改用 GitHub raw 截图地址。
- 构建产物统一 CRLF，避免每次构建产生几千行「只差换行符」的假 diff。

### 修复

- `@deepseek-ai/dsh-client-ui-layout` 的 peer 范围改为显式的 0.2.x 分支：semver 默认不放行预发布版本，原来的 `>=0.2.0-rc.1 <0.3.0-0` 匹配不到 `0.2.2-rc.5`，安装时会报 ERESOLVE。

## [1.0.0] - 2026-12-03

首个公开版本，并入此前开发分支的全部功能与修复。

### 新增

- **今日计划**：一天可编排多个训练项目，每个项目记录个数、组数、休息时长与训练感受；平板支撑等计时类项目记录持续时间。支持打卡与撤销打卡。
- **计划模板**：常用组合保存为模板，一键套用到任意日期；可重命名与删除。
- **训练统计**：按日 / 按周 / 按月三种口径，配合按日期 / 按训练项目两种维度；展示总当量、总组数、训练项目数，以及每日当量横向条形图。
- **训练历史**：打卡记录列表，显示计划名称与打卡时分。
- **导出报告**：一键导出 Markdown 报告，支持复制到剪贴板或直接保存到数据目录。
- **面板顶部信息条**：插件名称、版本号、`检查更新`（读取仓库标签比对版本）与仓库地址；点击名称打开插件详情页，「关于」对话框支持 Esc 关闭。
- **数据目录访问**：可在文件管理器中定位插件的数据文件与导出报告。
- **左侧栏入口**：随平台侧栏注册，显示哑铃图标与「健身打卡」名称。

### 安装

插件以 `link:` 方式挂在本地目录上，数据默认写入 `~/.dsh/dsh-keep-fit/dsh-keep-fit.json`（设置了 `DSH_HOME` 时为 `$DSH_HOME/dsh-keep-fit/`）。构建与自检见 [README.md](./README.md)。
