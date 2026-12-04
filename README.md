# 健身打卡（dsh-keep-fit）

DeepSeek Harness（DSH）插件：每日训练计划、模板复用、按日/周/月与训练项目的统计、历史记录管理，并支持导出 Markdown。

## 界面预览

**今日计划**

<img src="./assets/screenshots/today.png" width="971" height="550" alt="今日计划">

**计划模板**

<img src="./assets/screenshots/templates.png" width="974" height="671" alt="计划模板">

**统计**

<img src="./assets/screenshots/stats.png" width="981" height="674" alt="统计">

**历史**

<img src="./assets/screenshots/history.png" width="985" height="542" alt="历史">

- **形态**：一个宿主（Node）插件 + 一个客户端（React）面板
- **入口**：左侧栏「健身打卡」，点开是主面板，内含 *今日计划 / 计划模板 / 统计 / 历史* 四个标签页
- **数据**：全部存在本地一个 JSON 文件里，不联网
  - Windows：`C:\Users\<用户名>\.dsh\dsh-keep-fit\dsh-keep-fit.json`
  - 其它系统：`~/.dsh/dsh-keep-fit/dsh-keep-fit.json`（可用环境变量 `DSH_HOME` 改变根目录）
- **接口**：插件自己注册 `/dsh-keep-fit-api`，自己守两道门禁：Host 必须是回环地址且 Origin 与 Host 一致（挡 DNS rebinding / CSRF），浏览器发起的请求再走一遍 DSH 连接层的 `ctx.connection.requestRejection`（Host/Origin 检查 + 浏览器令牌）；本机 curl 与自检脚本不带 Origin，只受第一道约束，所以调试通道不会被令牌挡住
  - `state`、`data.normalize`、`data.reveal`
  - `template.save` / `template.delete`
  - `plan.save` / `plan.delete` / `plan.checkin` / `plan.cancel`
    - 打卡记录用 `planId` 挂在计划上：`plan.cancel` 撤销打卡时删记录，`plan.delete` 删计划时也把它的记录一起删（否则历史里会留下点不开、撤销不掉的孤儿，统计还会算进去）。返回里的 `removedLogs` 就是被一并清掉的记录条数
  - `history.clear`、`stats.export`（可导出 Markdown）
  - `plugin.info`（包名/版本/仓库/许可）、`update.check`（查 GitHub tag 比版本）
- **版本**：见 `scripts/package.json`。面板顶部那一行与「关于」弹窗都从这份文件读，改版本只改一处
- **包名**：`@langdex/dsh-keep-fit`（npm 要求全小写）。宿主的模块表按包名建行，所以 `client.js` 注册时用的 id 也由构建脚本从 `package.json` 里读，不要手写
- **仓库**：<https://github.com/Langdex/dsh-keep-fit>

> 数据文件由插件自己维护。手改也可以，但要保持 JSON 合法；插件读取时会做归一化，字段缺失或类型不对不会崩，只会被补默认值，坏文件会被备份成 `dsh-keep-fit.json.broken-<时间戳>`。
>
> 本插件早期叫 `keep-fit`，数据存在 `~/.dsh/keep-fit/keep-fit.json`。升级后首次启动会自动把那份数据复制到新目录（旧文件原地保留），不需要手动搬。

---

## 界面语言

插件内置中文与英文两套文案，切换按钮在面板顶部信息条的右侧（显示的是「要切过去的语言」：中文界面显示 `English`，英文界面显示 `中文`）。

语言按这三步决定，前一步有值就不再看后一步：

1. **插件内设置**：点顶部按钮切换，选择存进数据文件的 `settings.locale`（`zh-CN` / `en`）。
2. **跟随平台语言**：`settings.locale` 为空串时，按平台界面语言判断（`<html lang>` 或 `navigator.language`，`en*` 走英文）。
3. **默认中文**：都拿不到时用中文。

切换后立即生效：`settings.save` 写盘后 store 会重新拉一次数据，并在渲染前把模块级语言改成新值，所以不需要刷新页面。导出的 Markdown 报告也跟随这个设置——宿主进程拿不到平台界面语言，所以「跟随平台」在报告里表现为中文。

文案用「中文原文当 key」的 gettext 式词条（`src/shared/i18n.ts`），漏写英文条目时会安静地回落中文，因此 `node tools/i18n-check.mjs` 会把「源码里有、词典里没有」当成构建期错误。

## 一、项目结构

源码用 TypeScript 写，构建产物才是插件真正加载的 JS。

```
dsh-keep-fit/
├─ src/               ← 唯一源码目录，改代码只改这里
├─ scripts/           ← 构建产物 + npm 发布清单（插件运行时读这里，不要手改）
├─ assets/
│   ├─ icon-180.png    ← 插件市场图标（PNG，180×180）
│   └─ screenshots/    ← README 与插件市场用的界面截图
├─ tools/             ← 自检脚本 + 一个辅助 PS 脚本
├─ build.mjs          ← 构建脚本（esbuild 打包）
├─ build.bat          ← Windows 一键构建（双击即可）
├─ cordis.patch.yml   ← 仓库根的 bundle 补丁（插件市场按仓库根清单识别）
├─ docs/              ← 发布流程（RELEASE.md）与市场条目副本（marketplace.yml）
├─ screenshots.json   ← 插件市场界面截图清单
├─ tsconfig.json      ← 类型检查配置
├─ package.json       ← 仓库根清单：开发依赖 + dsh.bundle + 指向 scripts/ 的入口
├─ README.md
└─ LICENSE            ← MIT
```

> 为什么有两个 `package.json`：`package.json`（根）让仓库本身能被识别成一个 bundle（插件市场校验、源码安装都看它），`scripts/package.json` 是真正发到 npm 的清单。两者包名一致，发布只在 `scripts/` 里执行。

### `src/` 源码结构

```
src/
├─ shared/            前后端共用的纯逻辑（不碰 React，不碰 Node API）
│   ├─ types.ts        所有数据类型定义（Plan / Log / StatsResult …）
│   ├─ exercises.ts    训练项目表、固定 ID、PANEL_ID
│   ├─ normalize.ts    数据归一化：脏数据、旧字段名的兜底
│   ├─ date.ts         日期键、周/月起点、日期序列
│   ├─ time.ts         UTC+8 取时与格式化（唯一的取时出口）
│   └─ i18n.ts         中英词条（中文原文当 key）、语言判定与 t() 的纯实现
│
├─ host/              后端：跑在 DSH 主进程（Node）
│   ├─ index.ts        插件入口 apply()，注册 /dsh-keep-fit-api 路由
│   ├─ routes.ts       各接口的具体实现
│   ├─ storage.ts      dsh-keep-fit.json 的定位、原子读写、串行队列
│   ├─ http.ts         请求来源校验、body 解析、图标读取
│   ├─ stats.ts        统计计算（按日/周/月/项目聚合）
│   ├─ markdown.ts     导出 Markdown 的排版
│   ├─ update.ts       读 package.json 得到包名/版本/仓库，并查 GitHub tag 比版本
│   └─ reveal.ts       调用系统文件管理器打开数据文件
│
├─ client/            前端：跑在界面里（React）
│   ├─ index.ts        插件入口：注册侧栏入口与主面板
│   ├─ store.ts        全局数据 store（拉取、提交、订阅）
│   ├─ api.ts          fetch 封装（路径解析、错误处理）
│   ├─ hooks.ts        useStore 等 hooks
│   ├─ shell.ts        面板外壳：顶部信息条 + 四个标签页
│   ├─ PanelIcon.ts    哑铃图标（侧栏入口与面板顶部共用同一段 path）
│   ├─ i18n.ts         当前界面语言：平台语言探测、setLocale、t()/tText()
│   ├─ styles.ts       插件全部 CSS
│   ├─ logic.ts        打卡相关的纯函数（当量换算、草稿生成…）
│   ├─ stats.ts        前端统计聚合
│   ├─ components/
│   │   ├─ basic.ts    Field / Btn / Msg 等基础组件
│   │   ├─ PluginHeader.ts  顶部信息条（名称/版本/包名/检查更新/仓库）与「关于」弹窗（Esc 可关）
│   └─ views/
│       ├─ TodayView.ts       今日计划：勾选打卡、编辑训练项
│       ├─ TemplatesView.ts   计划模板：保存/套用/删除
│       ├─ StatsView.ts       统计：日/周/月/项目
│       └─ HistoryView.ts     历史：清空历史、打开数据文件、导出
│
├─ raise-ps.ps1       静态资源：抬起资源管理器窗口的 PowerShell 脚本
├─ icon.svg           静态资源：插件图标
└─ shims.d.ts         React 与 node: 内置模块的最小类型声明（不装 @types）
```

### `tools/` 自检脚本

| 脚本 | 作用 | 依赖 |
|---|---|---|
| `probe.mjs` | 在假宿主里加载 `client.js`，断言注册了侧栏与主面板、模块只导出 `inject/apply`、无告警 | 无 |
| `client-compat.mjs` | 静态检查构建产物是否符合宿主契约（普通脚本、无顶层 import、不在顶层解析 React、`slots.inject` 传字符串…） | 无 |
| `render-check.mjs` | 用假 React 真渲染各视图，抓「组件里直接调 fetch」这类退化 | 无 |
| `notice-check.mjs` | 用假时钟验证「检查更新」的提示条 5 秒后自动消失、连点只保留最新计时 | 无 |
| `i18n-check.mjs` | 扫源码里的中文文案，断言中英词典没有漏翻，并验证插值/回落/语言归一 | 无 |
| `gate-check.mjs` | 用假请求头验证两道门禁：本机同源检查（回环 Host、Origin 一致、cross-site 拒绝）与连接层准入（放行/401/403/异常按拒绝/无 connection 时回退），并断言 `index.ts` 确实调了 `connectionRejection` | 无 |
| `release-check.mjs` | 发版清单体检：两处 `package.json` 的版本号/包名/`engines.dsh` 是否一致、peer 范围能不能匹配 0.2.x（含预发布）、CHANGELOG 与 tag 是否就位（`--release` 时严格） | 无 |
| `norm-check.mjs` | 归一化函数对脏数据的容错 | 无 |
| `host-check.mjs` | 后端各接口的单元级验证（临时目录里读写；不调 `data.reveal`，避免自检弹出资源管理器） | 无 |
| `link-check.mjs` | 在线检查插件路由是否正常（`node tools/link-check.mjs <端口>`） | 需要 DSH 在跑 |
| `loader-check.mjs` | 用**真的 Cordis** 加载产物，断言插件状态进入 `active` 且两个槽位都注册成功 | 见下 |
| `e2e.mjs` | 走真实后端跑一遍保存→打卡→撤销→删除（`node tools/e2e.mjs <端口>`） | 需要 DSH 在跑 |

`loader-check.mjs` 需要 `node_modules/@deepseek-ai/{cordis,cosmokit}`。它们是宿主自带的包，从 `app.asar` 里解出来放在该目录即可（`tools/asar.mjs` 提供了 `readText()` 等函数）；这两个目录不进版本库。

---

## 二、如何构建

### 前置条件

- Node.js 18 以上（开发机实测 v24）
- 首次构建需要 `npm install`（只装 `esbuild` 与 `typescript`，共约 30MB）

### 一键构建（Windows）

双击 `dsh-keep-fit\build.bat`。它会依次：

1. 缺依赖就自动 `npm install`
2. `tsc --noEmit` 类型检查（不产出文件，只报错）
3. `node build.mjs` 打包到 `scripts/`
4. 跑 `probe` + `client-compat` + `notice-check` + `i18n-check` + `gate-check` + `release-check` 自检

看到「构建完成」即成功。

### 命令行构建

```bat
cd /d D:\path\to\dsh-keep-fit

npm install            :: 首次
npm run typecheck      :: 只做类型检查
npm run build          :: 构建到 scripts\
```

### 产物

| 文件 | 说明 |
|---|---|
| `scripts/client.js` | 客户端，**IIFE 普通脚本**。执行时只调用 `window.__ModuleLoader__.load({ id, factory })` 注册工厂；React 必须等到 factory 真正执行（materialize）时才 `require('react')` |
| `scripts/index.js` | 宿主入口，**ESM**，被 Cordis 直接 `import`；`node:` 内置模块为 external |
| `scripts/raise-ps.ps1`、`scripts/icon.svg` | 静态资源，原样拷贝 |
| `scripts/package.json` | 插件清单（`dsh.client`、`files`、`exports`） |

构建完成后，**重启 DeepSeek 客户端**即可生效，不需要重新安装插件。

---

### 发布到 npm

构建产物和 npm 清单都在 `scripts/`，所以发布只在那个目录里执行：

```bash
cd scripts
npm publish          # 版本号在 scripts/package.json 里改
```

注意几点：

- 账号开了 2FA 时，CI/命令行发布要用带 **Bypass two-factor authentication** 的 Automation token，普通 2FA 会报 `EOTP`。
- 新版 npm 会先走 *staged* 流程（先出现 `0.0.0-stage` 占位版本），之后才变成正式版本；同版本重发会报 `409 Cannot publish over previously staged version`。
- 发布后 `scripts/README.md` 会成为 npm 页面正文，里面的截图用 GitHub raw 绝对地址（npm 页面没有仓库目录结构）。
- `@deepseek-ai/dsh-client-ui-layout` 是可选 peer，范围写成显式的 0.2.x 分支，因为 semver 默认不放行预发布版本。

## 三、开发约定

- 改代码只改 `src/`。`scripts/` 是产物，手改会在下次构建时被覆盖。
- 新增的 `.ts` 只要被 `import` 到就会自动打包，无需改配置。
- 新增**不经过编译**的静态文件（`.ps1` / `.svg` / `.json`），必须同时加进 `build.mjs` 的 `STATIC_FILES` 白名单和 `scripts/package.json` 的 `files`，否则不会被拷贝。
- `@shared/*` 指向 `src/shared/*`（见 `tsconfig.json` 的 `paths`），前后端都能用。
- 不装 `@types/react` / `@types/node`：宿主提供运行时，类型声明写在 `src/shims.d.ts`。
- 几条踩过的坑（改动前值得看一眼）：
  - `slots.inject(key, cb)` 的 `key` 必须是**槽位名字符串**，传数组不会报错，只会静默不注册 —— 表现就是「日志里模块激活了，侧栏却没有入口」。
  - React 不能在产物顶层解析，只能在 factory 里 `require('react')`，否则整个 bundle 在宿主初始化阶段就抛错。
  - `.bat` 文件必须是 **CRLF** 换行，LF 换行会让 cmd 把命令行截断成碎片。
  - 数据写盘用「临时文件 + rename」，改存储逻辑时不要破坏这个原子性。

## 四、安装与启用

在 DSH 里通过插件管理器安装本目录：

```
plugin_manager(target: "include:dsh-keep-fit", enabled: true)
```

或者直接把它加进 profile 依赖（指向本目录的 `scripts`）：

```json
"dependencies": { "dsh-keep-fit": "link:D:/path/to/dsh-keep-fit/scripts" }
```

启用后重启客户端，左侧栏出现「健身打卡」。

## 五、许可证

[MIT](./LICENSE)
