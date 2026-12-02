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
.kf-head { display: flex; flex-direction: column; gap: 4px; }
.kf-title { margin: 0; font-size: 18px; font-weight: 600; }
.kf-sub { font-size: 12px; opacity: 0.65; }
.kf-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.kf-row-between { justify-content: space-between; }
.kf-hint { font-size: 12px; line-height: 1.6; padding: 8px 10px; border-radius: 8px; border: 1px dashed rgba(200, 60, 60, 0.45); opacity: 0.85; }
.kf-grow { flex: 1 1 auto; min-width: 0; }
.kf-tabs { display: flex; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid rgba(128, 128, 128, 0.22); padding-bottom: 8px; }
.kf-tab { padding: 6px 12px; border-radius: 8px; border: 1px solid transparent; background: transparent; color: inherit; cursor: pointer; font-size: 13px; }
.kf-tab:hover { background: rgba(128, 128, 128, 0.12); }
.kf-tab[data-active='true'] { border-color: rgba(64, 120, 240, 0.55); background: rgba(64, 120, 240, 0.14); font-weight: 600; }
.kf-card { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border-radius: 12px; border: 1px solid rgba(128, 128, 128, 0.24); background: rgba(128, 128, 128, 0.06); }
.kf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.kf-metric { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(128, 128, 128, 0.2); }
.kf-metric b { font-size: 20px; font-weight: 600; }
.kf-item { display: grid; grid-template-columns: 110px repeat(4, minmax(64px, 1fr)) 110px auto; gap: 8px; align-items: center; }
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
.kf-bars { display: flex; align-items: flex-end; gap: 4px; height: 120px; padding: 4px; border-radius: 8px; border: 1px solid rgba(128, 128, 128, 0.2); }
.kf-bar-row { display: grid; grid-template-columns: 90px 1fr 64px; gap: 8px; align-items: center; font-size: 12px; }
.kf-bar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kf-bar-track { height: 10px; border-radius: 999px; background: rgba(128, 128, 128, 0.2); overflow: hidden; }
.kf-bar-fill { height: 100%; border-radius: 999px; background: rgba(64, 120, 240, 0.75); }
.kf-bar-value { text-align: right; opacity: 0.75; }
.kf-split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 900px) {
  .kf-split { grid-template-columns: minmax(0, 1fr); }
  .kf-item { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.kf-anchor { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
`

const STYLE_MARK = 'data-dsh-keep-fit'

/** 把样式塞进 <head>，只塞一次（面板反复挂载不会堆出多个 style 标签）。 */
export function useStyle(): void {
  if (typeof document === 'undefined' || !document.head) return
  if (typeof document.querySelector === 'function' && document.querySelector(`style[${STYLE_MARK}]`)) return
  const style = document.createElement('style')
  style.setAttribute(STYLE_MARK, 'true')
  style.textContent = CSS
  document.head.appendChild(style)
}
