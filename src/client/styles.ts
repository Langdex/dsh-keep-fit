/**
 * 插件自己的样式表。
 *
 * 注意 .kf-select option / optgroup 那两行：<option> 是浏览器自绘的，
 * 不继承 select 的 color/background，只在 select 上设颜色会出现“白底白字”。
 * 而且宿主深浅主题的 CSS 变量在 option 上不可靠，所以这里写死一对可读色。
 */
export const CSS = `
.kf-entry {
  /* 侧栏入口不再自带按钮：这一层只负责把 16×16 的图标居中。 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: inherit;
}
.kf-root {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px 22px 28px;
  font-size: 13px;
  line-height: 1.6;
  color: inherit;
}
.kf-head { display: flex; flex-direction: column; gap: 6px; }
.kf-headline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kf-logo { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 8px; background: rgba(64, 120, 240, 0.16); color: var(--dsw-alias-state-business-primary, rgb(64, 120, 240)); flex: none; }
.kf-logo-svg { display: block; }
.kf-title { margin: 0; font-size: 18px; font-weight: 600; }
.kf-badge { font-size: 11px; line-height: 18px; padding: 0 7px; border-radius: 9px; border: 1px solid rgba(128, 128, 128, 0.35); opacity: 0.8; font-variant-numeric: tabular-nums; }
.kf-pkg { font-size: 12px; padding: 1px 6px; border: 0; border-radius: 6px; background: transparent; color: inherit; opacity: 0.6; cursor: pointer; font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
.kf-pkg:hover { opacity: 1; background: rgba(128, 128, 128, 0.16); text-decoration: underline; }
.kf-headline-actions { display: flex; align-items: center; gap: 2px; margin-left: 2px; }
.kf-iconbtn { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; padding: 0; border-radius: 8px; border: 1px solid transparent; background: transparent; color: inherit; opacity: 0.7; cursor: pointer; text-decoration: none; }
.kf-iconbtn:hover { opacity: 1; background: rgba(128, 128, 128, 0.16); }
.kf-iconbtn:disabled { cursor: progress; opacity: 0.5; }
.kf-langbtn { width: auto; min-width: 30px; padding: 0 6px; font-size: 12px; font-weight: 600; letter-spacing: 0.02em; }
.kf-spin { animation: kf-spin 0.9s linear infinite; }
@keyframes kf-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.kf-sub { font-size: 12px; opacity: 0.65; }
.kf-update { display: flex; align-items: center; gap: 8px; font-size: 12px; padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(128, 128, 128, 0.28); }
.kf-update[data-tone='new'] { border-color: var(--dsw-alias-state-success-primary, rgba(64, 160, 90, 0.6)); }
.kf-update[data-tone='warn'] { border-color: var(--dsw-alias-state-warn-primary, rgba(200, 140, 60, 0.6)); }
.kf-link { border: 0; background: transparent; padding: 0; color: var(--dsw-alias-state-business-primary, rgb(64, 120, 240)); cursor: pointer; font: inherit; text-decoration: none; }
.kf-link:hover { text-decoration: underline; }
.kf-mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px; }
.kf-mask { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45)); }
.kf-about { width: min(360px, calc(100vw - 40px)); max-height: calc(100vh - 80px); overflow: auto; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3)); background: var(--dsw-alias-bg-layer-2, rgba(250, 250, 250, 0.98)); color: var(--dsw-alias-label-primary, inherit); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.25); }
.kf-about-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; font-size: 13px; font-weight: 600; border-bottom: 1px solid rgba(128, 128, 128, 0.22); }
.kf-about-close { border: 0; background: transparent; color: inherit; font-size: 18px; line-height: 1; cursor: pointer; opacity: 0.7; padding: 0 4px; }
.kf-about-close:hover { opacity: 1; }
.kf-about-body { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 20px 18px 18px; text-align: center; }
.kf-about-logo { display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 12px; background: rgba(64, 120, 240, 0.18); color: var(--dsw-alias-state-business-primary, rgb(64, 120, 240)); }
.kf-about-name { font-size: 16px; font-weight: 600; }
.kf-about-desc { margin: 4px 0 0; font-size: 12px; line-height: 1.7; opacity: 0.7; }
.kf-about-list { width: 100%; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; text-align: left; }
.kf-about-row { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 10px; align-items: baseline; font-size: 12px; }
.kf-about-row dt { opacity: 0.6; }
.kf-about-row dd { margin: 0; min-width: 0; word-break: break-all; }
.kf-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kf-row-between { justify-content: space-between; }
.kf-hint { font-size: 12px; line-height: 1.6; padding: 8px 10px; border-radius: 8px; border: 1px dashed rgba(200, 60, 60, 0.45); opacity: 0.85; }
.kf-grow { flex: 1 1 auto; min-width: 0; }
.kf-tabs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid rgba(128, 128, 128, 0.22); padding-bottom: 8px; }
.kf-tab { padding: 6px 12px; border-radius: 8px; border: 1px solid transparent; background: transparent; color: inherit; cursor: pointer; font-size: 13px; }
.kf-tab:hover { background: rgba(128, 128, 128, 0.12); }
.kf-tab[data-active='true'] { border-color: rgba(64, 120, 240, 0.55); background: rgba(64, 120, 240, 0.14); font-weight: 600; }
.kf-card { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border-radius: 12px; border: 1px solid rgba(128, 128, 128, 0.24); background: rgba(128, 128, 128, 0.06); }
.kf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.kf-metric { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(128, 128, 128, 0.2); }
.kf-metric b { font-size: 20px; font-weight: 600; }
.kf-item { display: grid; grid-template-columns: 110px repeat(4, minmax(64px, 1fr)) 110px auto; gap: 8px; align-items: end; }
.kf-field { display: flex; flex-direction: column; gap: 2px; font-size: 12px; opacity: 0.9; }
.kf-input, .kf-select { width: 100%; box-sizing: border-box; padding: 5px 8px; border-radius: 8px; border: 1px solid rgba(128, 128, 128, 0.4); background: transparent; color: inherit; font: inherit; }
.kf-select option, .kf-select optgroup { background: #ffffff !important; color: #1f2329 !important; }
.kf-btn { padding: 5px 12px; border-radius: 8px; border: 1px solid rgba(128, 128, 128, 0.4); background: transparent; color: inherit; cursor: pointer; font-size: 13px; }
.kf-btn:hover { background: rgba(128, 128, 128, 0.14); }
.kf-btn[data-kind='primary'] { border-color: rgba(64, 120, 240, 0.7); background: rgba(64, 120, 240, 0.16); }
.kf-btn[data-kind='danger'] { border-color: rgba(200, 60, 60, 0.6); color: rgba(200, 60, 60, 0.95); }
.kf-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.kf-empty { padding: 16px; text-align: center; font-size: 12px; opacity: 0.6; border: 1px dashed rgba(128, 128, 128, 0.35); border-radius: 10px; }
.kf-msg { padding: 6px 10px; border-radius: 8px; font-size: 12px; background: rgba(128, 128, 128, 0.12); }
.kf-msg[data-tone='ok'] { border: 1px solid rgba(40, 160, 90, 0.5); }
.kf-msg[data-tone='err'] { border: 1px solid rgba(200, 60, 60, 0.5); }
.kf-list { display: flex; flex-direction: column; gap: 8px; }
.kf-pill { padding: 1px 8px; border-radius: 999px; border: 1px solid rgba(128, 128, 128, 0.4); font-size: 11px; }
.kf-muted { font-size: 12px; opacity: 0.6; }
.kf-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.kf-table th, .kf-table td { text-align: left; padding: 6px 8px; border-bottom: 1px solid rgba(128, 128, 128, 0.18); }
.kf-chart { display: flex; flex-direction: column; gap: 10px; }
/* 按月 28~31 天：列表超过这个高度就滚动，卡片本身不再变长 */
.kf-bar-scroll { max-height: 320px; overflow-y: auto; padding-right: 6px; scrollbar-width: thin; }
.kf-bar-row { display: grid; grid-template-columns: 90px 1fr 64px; gap: 8px; align-items: center; font-size: 12px; }
.kf-bar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* track 是 grid item，会被块化；里面的 fill 是普通 span，必须显式 display:block，
   否则 inline 元素上的 width/height 直接被忽略——横向条形图就只剩一条空槽。 */
.kf-bar-track { display: block; height: 10px; border-radius: 999px; background: rgba(128, 128, 128, 0.2); overflow: hidden; }
.kf-bar-fill { display: block; height: 100%; border-radius: 999px; background: rgba(64, 120, 240, 0.75); }
.kf-bar-value { text-align: right; opacity: 0.75; }
.kf-split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 900px) {
  .kf-split { grid-template-columns: minmax(0, 1fr); }
  .kf-item { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
/* 统计页表头：2×2 网格（左列切换标签、右列基准日与导出），同一行共享行高，左右水平对齐 */
.kf-stats-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 16px;
  row-gap: 10px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.22);
  padding-bottom: 10px;
}
/*
 * 每一格先按内容宽度收缩（分割线才只画在自己那段内容下面），并清掉 .kf-tabs 自带的边线与内边距。
 * 注意：这里必须用 .kf-stats-top > *（权重 0,1,0），不能再写 .kf-stats-top .kf-tabs——
 * 后者与 nth-child 规则同权重却更靠后，会把左侧那条分割线一起抹掉。另外本文件是模板字符串，
 * CSS 注释里出现反引号会直接截断模板，类型检查会报 Expression expected。
 */
.kf-stats-top > * { justify-self: start; border-bottom: 0; padding-bottom: 0; }
.kf-stats-top > :nth-child(even) { justify-self: end; }
/* 第一行左右各一条分割线（左在标签下、右在基准日下），第二行不画 */
.kf-stats-top > :nth-child(-n + 2) {
  align-self: stretch;
  border-bottom: 1px solid rgba(128, 128, 128, 0.28);
  padding-bottom: 8px;
}
/* 标签组在网格里不画边线，但按钮要居中，避免被拉伸得比下一行高 */
.kf-stats-top .kf-tabs { align-items: center; }
.kf-anchor-end { justify-content: flex-end; }
.kf-anchor { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
`

const STYLE_MARK = 'data-dsh-keep-fit'

/**
 * 把样式塞进 <head>：只保留一个 style 标签，但**每次都覆盖成当前 CSS**。
 *
 * 之前是「有标签就直接 return」，结果热更新/模块重载后 JS 换成新结构、样式却还是旧的那份，
 * 新版表头（.kf-stats-top 网格）拿不到 display:grid，四个格子被当成普通 div 竖着堆起来。
 */
export function useStyle(): void {
  if (typeof document === 'undefined' || !document.head) return
  const selector = `style[${STYLE_MARK}]`
  const existing = typeof document.querySelector === 'function' ? document.querySelector(selector) : null
  if (existing) {
    if (existing.textContent !== CSS) existing.textContent = CSS
    return
  }
  const style = document.createElement('style')
  style.setAttribute(STYLE_MARK, "true")
  style.textContent = CSS
  document.head.appendChild(style)
}
