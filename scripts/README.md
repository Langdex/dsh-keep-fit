# 健身打卡 · dsh-keep-fit

DeepSeek Harness（DSH）插件：给「每天练什么、练了多少」做记录与统计。安装后在左侧栏出现哑铃图标入口，面板内有四个分页。

## 界面预览

**今日计划**

<img src="https://raw.githubusercontent.com/Langdex/dsh-keep-fit/main/assets/screenshots/today.png" width="971" height="550" alt="今日计划">

**计划模板**

<img src="https://raw.githubusercontent.com/Langdex/dsh-keep-fit/main/assets/screenshots/templates.png" width="974" height="671" alt="计划模板">

**统计**

<img src="https://raw.githubusercontent.com/Langdex/dsh-keep-fit/main/assets/screenshots/stats.png" width="981" height="674" alt="统计">

**历史**

<img src="https://raw.githubusercontent.com/Langdex/dsh-keep-fit/main/assets/screenshots/history.png" width="985" height="542" alt="历史">
## 安装

在 DSH 的插件市场 / 插件管理器里搜 `@langdex/dsh-keep-fit` 安装，重启客户端即可。

命令行等价方式（装进指定 profile）：

```bash
dsh plugin add @langdex/dsh-keep-fit
```

> 用命令行装完若插件列表里没有，需要把它加进该 profile `package.json` 的 `dsh.profile.bundles`。

## 能做什么

- **今日计划**：一天可编排多个训练项目，记个数、组数、休息时长与训练感受；平板支撑这类计时项目记持续时间。支持打卡与撤销。
- **计划模板**：常用组合存成模板，一键套用到任意日期。
- **统计**：按日 / 按周 / 按月，配合按日期 / 按训练项目两个维度；总当量、总组数、训练项目数与每日当量条形图。
- **历史**：打卡记录列表，含打卡时分。
- **导出**：一键生成 Markdown 报告，可复制或保存到数据目录。

## 数据

所有记录以 JSON 存在本机：

```
~/.dsh/dsh-keep-fit/dsh-keep-fit.json      # 设置了 DSH_HOME 时为 $DSH_HOME/dsh-keep-fit/
```

文件损坏时会自动备份成 `dsh-keep-fit.json.broken-<时间戳>`，不会直接丢数据。面板「历史」分页右上角可以清空全部历史，或在文件管理器中定位该文件。

## 说明

- 依赖 `@deepseek-ai/dsh-client-ui-layout` 提供的侧栏与面板挂载点（由 DSH 自身提供，无需单独安装）。
- 源码与构建方式：https://github.com/Langdex/dsh-keep-fit

## 许可

MIT
