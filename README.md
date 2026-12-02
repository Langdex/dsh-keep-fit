# 健身打卡（dsh-keep-fit）

DeepSeek Harness（DSH）插件：每日训练计划、模板复用、按日/周/月与训练项目的统计、历史记录管理，并支持导出 Markdown。

- **形态**：一个宿主（Node）插件 + 一个客户端（React）面板
- **入口**：左侧栏「健身打卡」，点开是主面板，内含 *今日计划 / 计划模板 / 统计 / 历史* 四个标签页
- **数据**：全部存在本地一个 JSON 文件里，不联网
  - Windows：`C:\Users\<用户名>\.dsh\dsh-keep-fit\dsh-keep-fit.json`
  - 其它系统：`~/.dsh/dsh-keep-fit/dsh-keep-fit.json`（可用环境变量 `DSH_HOME` 改变根目录）
- **接口**：插件自己注册 `/dsh-keep-fit-api`（仅回环地址可访问）
  - `state`、`data.normalize`、`data.reveal`
  - `template.save` / `template.delete`
  - `plan.save` / `plan.delete` / `plan.checkin` / `plan.cancel`
  - `history.clear`、`stats.export`（可导出 Markdown）
- **版本**：见 `scripts/package.json`

> 数据文件由插件自己维护。手改也可以，但要保持 JSON 合法；插件读取时会做归一化，字段缺失或类型不对不会崩，只会被补默认值，坏文件会被备份成 `dsh-keep-fit.json.broken-<时间戳>`。
>
> 本插件早期叫 `keep-fit`，数据存在 `~/.dsh/keep-fit/keep-fit.json`。升级后首次启动会自动把那份数据复制到新目录（旧文件原地保留），不需要手动搬。

---

## 一、项目结构

源码用 TypeScript 写，构建产物才是插件真正加载的 JS。

```
dsh-keep-fit/
├─ src/               ← 唯一源码目录，改代码只改这里
├─ scripts/           ← 构建产物（插件运行时读这里，不要手改）
├─ tools/             ← 自检脚本 + 一个辅助 PS 脚本
├─ build.mjs          ← 构建脚本（esbuild 打包）
├─ build.bat          ← Windows 一键构建（双击即可）
├─ tsconfig.json      ← 类型检查配置
├─ package.json       ← 开发依赖（esbuild / typescript）
├─ README.md
└─ LICENSE            ← MIT
```

### `src/` 源码结构

```
src/
├─ shared/            前后端共用的纯逻辑（不碰 React，不碰 Node API）
│   ├─ types.ts        所有数据类型定义（Plan / Log / StatsResult …）
│   ├─ exercises.ts    训练项目表、固定 ID、PANEL_ID
│   ├─ normalize.ts    数据归一化：脏数据、旧字段名的兜底
│   └─ date.ts         日期键、周/月起点、日期序列
│
├─ host/              后端：跑在 DSH 主进程（Node）
│   ├─ index.ts        插件入口 apply()，注册 /dsh-keep-fit-api 路由
│   ├─ routes.ts       各接口的具体实现
│   ├─ storage.ts      dsh-keep-fit.json 的定位、原子读写、串行队列
│   ├─ http.ts         请求来源校验、body 解析、图标读取
│   ├─ stats.ts        统计计算（按日/周/月/项目聚合）
│   ├─ markdown.ts     导出 Markdown 的排版
│   └─ reveal.ts       调用系统文件管理器打开数据文件
│
├─ client/            前端：跑在界面里（React）
│   ├─ index.ts        插件入口：注册侧栏入口与主面板
│   ├─ store.ts        全局数据 store（拉取、提交、订阅）
│   ├─ api.ts          fetch 封装（路径解析、错误处理）
│   ├─ hooks.ts        useStore 等 hooks
│   ├─ shell.ts        面板外壳：标题栏 + 四个标签页
│   ├─ PanelIcon.ts    侧栏用的哑铃图标
│   ├─ styles.ts       插件全部 CSS
│   ├─ logic.ts        打卡相关的纯函数（当量换算、草稿生成…）
│   ├─ stats.ts        前端统计聚合
│   ├─ components/
│   │   ├─ basic.ts    Field / Btn / Msg 等基础组件
│   │   └─ chart.ts    图表：优先用宿主提供的 AXI 图表，拿不到就退化成纯 div 柱图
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
| `norm-check.mjs` | 归一化函数对脏数据的容错 | 无 |
| `host-check.mjs` | 后端各接口的单元级验证（临时目录里读写） | 无 |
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
4. 跑 `probe` + `client-compat` 自检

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
