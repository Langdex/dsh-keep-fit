(() => {
  // src/client/react-host.ts
  var hostReact = null;
  function bindReact(react) {
    if (react && typeof react.createElement === "function") hostReact = react;
    return hostReact;
  }
  function getReact() {
    return hostReact;
  }

  // src/shared/i18n.ts
  var DEFAULT_LOCALE = "zh-CN";
  var LOCALE_LABELS = {
    "zh-CN": "\u4E2D\u6587",
    en: "English"
  };
  var EXERCISE_NAMES = {
    pushup: "\u4FEF\u5367\u6491",
    squat: "\u6DF1\u8E72",
    plank: "\u5E73\u677F\u652F\u6491",
    dumbbell: "\u54D1\u94C3",
    situp: "\u4EF0\u5367\u8D77\u5750"
  };
  var FEELING_NAMES = ["\u8F7B\u677E", "\u6B63\u5E38", "\u5403\u529B", "\u529B\u7AED"];
  var EN = {
    // 通用
    "\u5173\u95ED": "Close",
    "\u5DF2\u4FDD\u5B58": "Saved",
    "\u4FDD\u5B58": "Save",
    "\u53D6\u6D88": "Cancel",
    "\u5220\u9664": "Delete",
    "\u7F16\u8F91": "Edit",
    "\u786E\u5B9A": "OK",
    "\u8FD4\u56DE": "Back",
    "\u5237\u65B0": "Refresh",
    "\u590D\u5236": "Copy",
    "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F": "Copied to clipboard",
    "\u793A\u4F8B\u6570\u636E": "Sample data",
    // 插件与语言
    "\u5065\u8EAB\u6253\u5361": "Keep Fit",
    "\u5207\u6362\u754C\u9762\u8BED\u8A00": "Switch language",
    "\u8DDF\u968F\u7CFB\u7EDF\u8BED\u8A00": "Follow system language",
    // 面板外壳
    "\u4ECA\u65E5\u8BA1\u5212": "Today",
    "\u8BA1\u5212\u6A21\u677F": "Templates",
    "\u7EDF\u8BA1": "Stats",
    "\u5386\u53F2": "History",
    "\u8BB0\u5F55\u4ECA\u5929\u7684\u8BAD\u7EC3\uFF0C\u6253\u5361\u540E\u8FDB\u5386\u53F2\u4E0E\u7EDF\u8BA1": "Log today\u2019s training \u2014 check-ins feed History and Stats",
    "\u52A0\u8F7D\u5931\u8D25\uFF1A{msg}": "Failed to load: {msg}",
    "\u6B63\u5728\u52A0\u8F7D\u6570\u636E\u2026": "Loading data\u2026",
    // 顶部信息条
    "\u67E5\u770B\u63D2\u4EF6\u8BE6\u60C5": "Plugin details",
    "\u5173\u4E8E": "About",
    "\u63D2\u4EF6\u8BE6\u60C5": "Plugin details",
    "\u68C0\u67E5\u66F4\u65B0": "Check for updates",
    "\u6253\u5F00 GitHub \u4ED3\u5E93": "Open the GitHub repository",
    "\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A{msg}": "Update check failed: {msg}",
    "\u4ED3\u5E93\u8FD8\u6CA1\u6709\u53D1\u5E03\u7248\u672C\uFF08\u6CA1\u6709 tag\uFF09": "No published release yet (no tags)",
    "\u53D1\u73B0\u65B0\u7248\u672C v{latest}\uFF08\u5F53\u524D v{current}\uFF09\xB7 \u53BB Releases \u4E0B\u8F7D": "New version v{latest} is available (current v{current}) \xB7 download from Releases",
    "\u5DF2\u662F\u6700\u65B0\u7248\u672C v{current}": "You are on the latest version v{current}",
    "\u6253\u5F00 Releases": "Open Releases",
    "\u5305\u540D": "Package",
    "GitHub \u4ED3\u5E93": "GitHub repository",
    "\u7248\u672C": "Version",
    "\u8BB8\u53EF": "License",
    "\u4F5C\u8005": "Author",
    "\u6570\u636E\u76EE\u5F55": "Data directory",
    // 训练项目与感受
    "\u4FEF\u5367\u6491": "Push-up",
    "\u6DF1\u8E72": "Squat",
    "\u5E73\u677F\u652F\u6491": "Plank",
    "\u54D1\u94C3": "Dumbbell",
    "\u4EF0\u5367\u8D77\u5750": "Sit-up",
    "\u8F7B\u677E": "Easy",
    "\u6B63\u5E38": "Normal",
    "\u5403\u529B": "Hard",
    "\u529B\u7AED": "Maxed out",
    // 单位
    "\u4E2A": "reps",
    "\u7EC4": "sets",
    "\u79D2": "sec",
    "\u5206\u949F": "min",
    "\u6B21": "times",
    // 今日计划 / 编辑行
    "\u6570\u636E\u63A5\u53E3\u672A\u5C31\u7EEA": "Data interface not ready",
    "\u8BA1\u5212\u4E0D\u5B58\u5728": "Plan not found",
    "\u4ECA\u65E5\u8BAD\u7EC3": "Today\u2019s workout",
    "\u672A\u547D\u540D\u6A21\u677F": "Untitled template",
    "\u8BAD\u7EC3": "Workout",
    "\u540D\u79F0": "Name",
    "\u4F8B\u5982\uFF1A\u6668\u7EC3\u3001\u80F8\u817F\u65E5": "e.g. morning session, chest & legs",
    "\u5DF2\u4FDD\u5B58\u300C{name}\u300D": "Saved \u300C{name}\u300D",
    "\u5DF2\u5220\u9664\u300C{name}\u300D\uFF0C\u8FDE\u5B83\u7684 1 \u6761\u6253\u5361\u8BB0\u5F55\u4E00\u8D77\u6E05\u6389": "Deleted \u300C{name}\u300D together with its 1 check-in record",
    "\u5DF2\u5220\u9664\u8BE5\u8BA1\u5212": "Plan deleted",
    "\u5DF2\u5957\u7528\u6A21\u677F\u300C{name}\u300D\uFF0C\u786E\u8BA4\u540E\u70B9\u4FDD\u5B58": "Applied template \u300C{name}\u300D \u2014 review and save",
    "\u4ECA\u5929\uFF08{date}\uFF09": "Today ({date})",
    "\u5171 {n} \u6761": "{n} in total",
    "\u4ECA\u5929\u8FD8\u6CA1\u6709\u8BAD\u7EC3\u8BA1\u5212\uFF0C\u5148\u5728\u4E0B\u9762\u65B0\u5EFA\u4E00\u6761": "No plan for today yet \u2014 create one below",
    "\u672A\u547D\u540D\u8BAD\u7EC3": "Untitled workout",
    "\u8BA1\u65F6\u9879\u76EE\uFF08\u5E73\u677F\u652F\u6491\uFF09\u6309 10 \u79D2 \u2248 1 \u4E2A\u5F53\u91CF\u6298\u7B97": "Timed exercises (plank) count 10 s \u2248 1 rep",
    "{n} \u4E2A\u5F53\u91CF": "{n} volume",
    "\u7EA6 {n} \u4E2A\u5F53\u91CF": "about {n} volume",
    "\u5DF2\u64A4\u9500\u6253\u5361": "Check-in undone",
    "\u5DF2\u5B8C\u6210\u300C{name}\u300D\uFF0C\u5DF2\u6253\u5361": "\u300C{name}\u300D completed \u2014 checked in",
    "\u7F16\u8F91\u8BAD\u7EC3\u8BA1\u5212": "Edit workout plan",
    "\u65B0\u5EFA\u8BAD\u7EC3\u8BA1\u5212": "New workout plan",
    "\u53EF\u4ECE\u6A21\u677F\u5957\u7528\uFF1A": "Templates available: ",
    "\uFF0B \u6DFB\u52A0\u8BAD\u7EC3\u9879\u76EE": "+ Add exercise",
    "\u4FDD\u5B58\u4FEE\u6539": "Save changes",
    "\u4FDD\u5B58\u8BA1\u5212": "Save plan",
    "\u53D6\u6D88\u7F16\u8F91": "Cancel",
    "\u5957\u7528\u300C{name}\u300D": "Apply \u300C{name}\u300D",
    "\u6301\u7EED\u65F6\u95F4\uFF08\u79D2\uFF09": "Duration (s)",
    "\u6B21\u6570\uFF08\u4E2A\uFF09": "Reps",
    "\u4F11\u606F\uFF08\u79D2\uFF09": "Rest (s)",
    "\u8BAD\u7EC3\u611F\u53D7": "How it felt",
    "\u5220\u9664\u8FD9\u4E00\u9879": "Remove this exercise",
    "{reps} \u4E2A \xD7 {sets} \u7EC4": "{reps} reps \xD7 {sets} sets",
    "{duration} \u79D2 \xD7 {sets} \u7EC4": "{duration} s \xD7 {sets} sets",
    "{name} {summary} \xB7 \u4F11\u606F {sec}s \xB7 {feeling}": "{name} {summary} \xB7 rest {sec}s \xB7 {feeling}",
    // 统计
    "\u6309\u65E5": "Day",
    "\u6309\u5468": "Week",
    "\u6309\u6708": "Month",
    "\u6309\u65E5\u671F": "By date",
    "\u6309\u8BAD\u7EC3\u9879\u76EE": "By exercise",
    "\u7EDF\u8BA1\u57FA\u51C6\u65E5": "As of",
    "\u56DE\u5230\u4ECA\u5929": "Back to today",
    "\u5BFC\u51FA Markdown \u62A5\u544A\uFF0C\u53EF\u4EE5\u76F4\u63A5\u8D34\u8FDB\u7B14\u8BB0\u6216\u804A\u5929": "Export a Markdown report you can paste into notes or chat",
    "\u5BFC\u51FA Markdown": "Export Markdown",
    "\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230\u6570\u636E\u76EE\u5F55\u7684 reports \u6587\u4EF6\u5939": "Also write it into the reports folder under the data directory",
    "\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230\u6570\u636E\u76EE\u5F55": "Export and save to data dir",
    "{from} ~ {to} \xB7 \u5171 {n} \u5929 \xB7 \u6253\u5361 {m} \u6B21": "{from} ~ {to} \xB7 {n} days \xB7 {m} check-ins",
    "\u603B\u5F53\u91CF": "Volume",
    "\u603B\u7EC4\u6570": "Sets",
    "\u8BAD\u7EC3\u9879\u76EE": "Exercises",
    "\u9879": "items",
    "\u6BCF\u65E5\u5F53\u91CF": "Volume per day",
    "\u8FD9\u6BB5\u65F6\u95F4\u6CA1\u6709\u8BAD\u7EC3\u8BB0\u5F55": "No records in this period",
    "\u6309\u8BAD\u7EC3\u9879\u76EE\u7684\u5F53\u91CF": "Volume by exercise",
    "{date}\uFF1A{n} \u4E2A\u5F53\u91CF / {m} \u7EC4": "{date}: {n} volume / {m} sets",
    "{name}\uFF1A{n} \u4E2A\u5F53\u91CF / {m} \u7EC4 / {k} \u6B21": "{name}: {n} volume / {m} sets / {k} times",
    "\u6B21\u6570": "Count",
    "\u5F53\u91CF": "Volume",
    "\u5BFC\u51FA\u63A5\u53E3\u672A\u5C31\u7EEA": "Export is not available",
    "\u5BFC\u51FA\u5185\u5BB9\u4E3A\u7A7A": "The export is empty",
    "\u5DF2\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230 {path}": "Exported and saved to {path}",
    "\u5DF2\u5BFC\u51FA {name}": "Exported {name}",
    "\u6570\u636E\u76EE\u5F55/reports": "data dir/reports",
    // 历史
    "\u8BAD\u7EC3\u5386\u53F2 \uFF08{n}\uFF09": "Training history ({n})",
    "\u6253\u5F00\u6587\u4EF6": "Open file",
    "\u5728\u6587\u4EF6\u7BA1\u7406\u5668\u4E2D\u5B9A\u4F4D dsh-keep-fit.json": "Reveal dsh-keep-fit.json in the file manager",
    "\u5220\u9664\u5386\u53F2": "Delete history",
    "\u786E\u8BA4\u6E05\u7A7A": "Confirm clearing",
    "\u5C06\u5220\u9664\u6240\u6709\u5386\u53F2\u8BAD\u7EC3\u8BB0\u5F55\uFF08\u5305\u62EC\u5DF2\u6253\u5361\u548C\u672A\u6253\u5361\u7684\u8BA1\u5212\u8BB0\u5F55\uFF09\uFF0C\u7EDF\u8BA1\u6570\u5B57\u4F1A\u540C\u6B65\u5F52\u96F6\uFF1B\u8BA1\u5212\u6A21\u677F\u4E0D\u53D7\u5F71\u54CD\u3002": "This deletes every training record (checked in or not) and resets the stats to zero. Plan templates are not affected.",
    "\u8FD8\u6CA1\u6709\u8BAD\u7EC3\u8BB0\u5F55\uFF0C\u53BB\u300C\u4ECA\u65E5\u8BA1\u5212\u300D\u6253\u5361\u4E00\u6B21\u770B\u770B": "No records yet \u2014 check in once from Today",
    "\u6253\u5361\u65F6\u95F4 {time}": "Checked in {time}",
    "\u5408\u8BA1\u7EA6 {n} \u4E2A\u5F53\u91CF": "about {n} volume in total",
    "\u5DF2\u6E05\u7A7A\u5386\u53F2\u8BB0\u5F55": "History cleared",
    "\u5386\u53F2\u8BB0\u5F55\u548C\u7EDF\u8BA1\u5DF2\u7ECF\u4E00\u8D77\u6E05\u7A7A": "History and stats were cleared together",
    "\u5DF2\u5728\u6587\u4EF6\u7BA1\u7406\u5668\u4E2D\u6253\u5F00\u6240\u5728\u76EE\u5F55\u5E76\u9009\u4E2D dsh-keep-fit.json\uFF1A{path}": "Opened the folder and selected dsh-keep-fit.json: {path}",
    "\u6253\u5F00\u6587\u4EF6\u5931\u8D25\uFF1A{msg}": "Failed to open the file: {msg}",
    "\u6CA1\u80FD\u542F\u52A8\u6587\u4EF6\u7BA1\u7406\u5668": "Could not start the file manager",
    // 打卡状态
    "\u6253\u5361": "Check in",
    "\u64A4\u9500\u6253\u5361": "Undo check-in",
    "\u5DF2\u6253\u5361": "Checked in",
    "\u672A\u6253\u5361": "Not checked in",
    "\u8FD8\u6CA1\u6709\u4ECA\u5929\u7684\u8BA1\u5212": "No plan for today yet",
    "\u8FD8\u6CA1\u6709\u6DFB\u52A0\u4EFB\u4F55\u8BAD\u7EC3\u9879\u76EE": "No exercises added yet",
    // 模板页与编辑行补充
    "\u9879\u76EE": "Exercise",
    "\u7EC4\u6570": "Sets",
    "\u6A21\u677F\u9700\u8981\u4E00\u4E2A\u540D\u5B57": "A template needs a name",
    "\u5DF2\u4FDD\u5B58\u6A21\u677F\u300C{name}\u300D": 'Saved template "{name}"',
    "\u5DF2\u6709\u6A21\u677F\uFF08{n}\uFF09": "Saved templates ({n})",
    "\u8FD8\u6CA1\u6709\u6A21\u677F\uFF0C\u628A\u5E38\u7528\u7EC4\u5408\u5B58\u4E0B\u6765\uFF0C\u4E4B\u540E\u4E00\u70B9\u5C31\u80FD\u5957\u7528": "No templates yet. Save a common combination and apply it later in one click.",
    "\u5DF2\u5220\u9664\u8BE5\u6A21\u677F": "Template deleted",
    "\u7F16\u8F91\u6A21\u677F": "Edit template",
    "\u65B0\u5EFA\u6A21\u677F": "New template",
    "\u4F8B\u5982\uFF1A\u6668\u7EC3\u4E09\u4EF6\u5957": "e.g. Morning three",
    "\u4FDD\u5B58\u6A21\u677F": "Save template",
    // 导出报告（宿主侧，键里带参数，跟界面文案分开写）
    "{name} {duration} \u79D2 \xD7 {sets} \u7EC4": "{name} {duration}s \xD7 {sets} sets",
    "{name} {reps} \u4E2A \xD7 {sets} \u7EC4": "{name} {reps} reps \xD7 {sets} sets",
    "# \u5065\u8EAB\u6253\u5361\u7EDF\u8BA1\uFF08{scope}\uFF09": "# Keep Fit stats ({scope})",
    "> \u751F\u6210\u65F6\u95F4\uFF1A{time}\uFF08UTC+8\uFF09": "> Generated at {time} (UTC+8)",
    "- \u533A\u95F4\uFF1A{from} ~ {to}": "- Range: {from} ~ {to}",
    "- \u6253\u5361\u5929\u6570\uFF1A{n}": "- Check-in days: {n}",
    "- \u8BAD\u7EC3\u5F53\u91CF\u5408\u8BA1\uFF1A{n}": "- Total volume: {n}",
    "- \u603B\u7EC4\u6570\uFF1A{n}": "- Total sets: {n}",
    "_\u8FD9\u4E2A\u533A\u95F4\u8FD8\u6CA1\u6709\u6253\u5361\u8BB0\u5F55\u3002_": "_No check-ins in this range yet._",
    "| \u8BAD\u7EC3\u9879\u76EE | \u6B21\u6570 | \u7EC4\u6570 | \u8BAD\u7EC3\u5F53\u91CF |": "| Exercise | Times | Sets | Volume |",
    "| --- | --- | --- | --- |": "| --- | --- | --- | --- |",
    "## \u6309\u8BAD\u7EC3\u9879\u76EE": "## By exercise",
    "## \u6309\u65E5\u660E\u7EC6": "## Daily detail",
    "| \u65E5\u671F | \u8BAD\u7EC3\u5F53\u91CF | \u7EC4\u6570 | \u611F\u53D7 |": "| Date | Volume | Sets | Feeling |",
    "\u3001": ", ",
    "## \u6253\u5361\u8BB0\u5F55": "## Check-ins",
    "- {item} \xB7 \u4F11\u606F {rest} \u79D2{feeling}": "- {item} \xB7 rest {rest}s{feeling}",
    "\u7531 dsh-keep-fit \u63D2\u4EF6\u751F\u6210\u3002": "Generated by the dsh-keep-fit plugin.",
    // package.json 的 description（「关于」弹窗里显示，两处清单保持同一句）
    "\u5065\u8EAB\u6253\u5361\uFF1A\u6BCF\u65E5\u8BAD\u7EC3\u8BA1\u5212\u3001\u6A21\u677F\u590D\u7528\u3001\u65E5/\u5468/\u6708\u4E0E\u8BAD\u7EC3\u9879\u76EE\u7EDF\u8BA1\uFF0C\u652F\u6301\u5BFC\u51FA Markdown\u3002": "Keep Fit: daily workout plans, reusable templates, day/week/month and per-exercise stats, with Markdown export.",
    // 检查更新的宿主侧提示
    "\u6CA1\u6709\u914D\u7F6E\u4ED3\u5E93\u5730\u5740": "No repository configured",
    "\u4ED3\u5E93\u4E0D\u5B58\u5728\u6216\u8FD8\u662F\u79C1\u6709\u7684": "Repository not found or still private",
    "GitHub \u63A5\u53E3\u9650\u6D41\u4E86\uFF0C\u8FC7\u4E00\u4F1A\u513F\u518D\u8BD5": "GitHub API rate limit hit, try again later",
    "GitHub \u8FD4\u56DE HTTP {status}": "GitHub responded HTTP {status}",
    "\u8FDE GitHub \u8D85\u65F6\u4E86": "GitHub request timed out"
  };
  function resolveLocale(raw) {
    const value = String(raw === null || raw === void 0 ? "" : raw).trim().toLowerCase();
    if (!value) return DEFAULT_LOCALE;
    if (value.startsWith("en")) return "en";
    if (value.startsWith("zh")) return "zh-CN";
    return DEFAULT_LOCALE;
  }
  function isLocale(raw) {
    return raw === "zh-CN" || raw === "en";
  }
  function normalizePreference(raw) {
    return isLocale(raw) ? raw : "";
  }
  function tr(locale2, text2, params) {
    const template = locale2 === "en" ? EN[text2] || text2 : text2;
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, key) => key in params ? String(params[key]) : match);
  }
  function otherLocale(locale2) {
    return locale2 === "en" ? "zh-CN" : "en";
  }

  // src/shared/exercises.ts
  function entry(id, unit) {
    const name = EXERCISE_NAMES[id] || id;
    return { id, name, label: name, unit, timed: unit === "seconds" };
  }
  var EXERCISES = [
    entry("pushup", "reps"),
    entry("squat", "reps"),
    entry("plank", "seconds"),
    entry("dumbbell", "reps"),
    entry("situp", "reps")
  ];
  var EXERCISE_MAP = new Map(EXERCISES.map((item) => [item.id, item]));
  var EXERCISE_IDS = EXERCISES.map((item) => item.id);
  var FEELINGS = [...FEELING_NAMES];
  var REST_DEFAULT = 120;
  var PANEL_ID = "dsh-keep-fit";
  var NS = "dsh-keep-fit";
  function isTimed(exerciseId) {
    return EXERCISE_MAP.get(exerciseId)?.timed === true;
  }

  // src/shared/time.ts
  var APP_OFFSET_MINUTES = 8 * 60;
  var OFFSET_MINUTES = APP_OFFSET_MINUTES;
  var pad2 = (value) => String(Math.floor(value)).padStart(2, "0");
  function offsetLabel(minutes = OFFSET_MINUTES) {
    const sign = minutes < 0 ? "-" : "+";
    const abs = Math.abs(Math.round(minutes));
    return `${sign}${pad2(abs / 60)}:${pad2(abs % 60)}`;
  }
  function isoWithOffset(ms = Date.now(), minutes = OFFSET_MINUTES) {
    const shifted = new Date(ms + minutes * 6e4);
    const date = `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
    const time = `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}:${pad2(shifted.getUTCSeconds())}`;
    return `${date}T${time}${offsetLabel(minutes)}`;
  }
  function nowIso(minutes = OFFSET_MINUTES) {
    return isoWithOffset(Date.now(), minutes);
  }
  function nowDateKey(minutes = OFFSET_MINUTES) {
    return isoWithOffset(Date.now(), minutes).slice(0, 10);
  }
  function toMs(value) {
    if (value === null || value === void 0 || value === "") return NaN;
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  function formatTime(value, minutes = OFFSET_MINUTES) {
    const ms = toMs(value);
    if (!Number.isFinite(ms)) return "";
    return isoWithOffset(ms, minutes).slice(11, 16);
  }

  // src/shared/date.ts
  function pad(n) {
    return String(n).padStart(2, "0");
  }
  function dateKey(ms = Date.now()) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function safeDateKey(value) {
    const s = String(value ?? "");
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : nowDateKey();
  }
  function shiftKey(key, delta) {
    const date = /* @__PURE__ */ new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + delta);
    return date.toISOString().slice(0, 10);
  }
  function weekStart(key) {
    const date = /* @__PURE__ */ new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    return date.toISOString().slice(0, 10);
  }
  function startOfMonth(key) {
    return `${key.slice(0, 7)}-01`;
  }

  // src/shared/normalize.ts
  var DATA_VERSION = 1;
  function num(value, min, max, fallback = 0) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }
  function text(value, max = 200) {
    if (value === null || value === void 0) return "";
    return String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);
  }
  function newId(prefix) {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  }
  function emptyData(recoveredFrom = "") {
    const data = {
      version: DATA_VERSION,
      // '' = 跟随平台语言；这里不给默认中文，否则「跟随平台」永远轮不到。
      settings: { locale: "" },
      templates: [],
      plans: [],
      logs: []
    };
    if (recoveredFrom) data.recoveredFrom = recoveredFrom;
    return data;
  }
  function normalizeItem(raw) {
    const exerciseId = EXERCISE_IDS.includes(raw?.exerciseId) ? String(raw.exerciseId) : "pushup";
    const timed = EXERCISES.find((item) => item.id === exerciseId)?.timed === true;
    return {
      // 保留前端 id（编辑计划时要靠它定位这一行），旧的 rest 字段也认。
      id: text(raw?.id, 80) || newId("it"),
      exerciseId,
      reps: timed ? 0 : num(raw?.reps, 0, 1e4),
      duration: timed ? num(raw?.duration, 0, 36e3) : 0,
      sets: num(raw?.sets, 1, 100, 1),
      restSeconds: num(raw?.restSeconds ?? raw?.rest, 0, 3600, REST_DEFAULT),
      feeling: text(raw?.feeling, 120)
    };
  }
  function normalizeItems(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 50).map(normalizeItem);
  }
  function normalizeTemplate(raw, options = {}) {
    const now = nowIso();
    return {
      id: typeof raw?.id === "string" && raw.id ? raw.id : newId("tpl"),
      // 名字留空，由界面按当前语言补「未命名模板」之类的占位；
      // 存成中文就会在英文界面里露出来。
      name: text(raw?.name, 60) || "",
      items: normalizeItems(raw?.items),
      note: text(raw?.note, 300),
      createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : now,
      updatedAt: now
    };
  }
  function normalizePlan(raw, options = {}) {
    const now = nowIso();
    const done = raw?.done === true || options.client === true && raw?.checkedIn === true;
    return {
      id: typeof raw?.id === "string" && raw.id ? raw.id : newId("plan"),
      date: safeDateKey(raw?.date),
      name: text(raw?.name, 60) || "",
      items: normalizeItems(raw?.items),
      note: text(raw?.note, 300),
      templateId: typeof raw?.templateId === "string" ? raw.templateId : "",
      done,
      doneAt: done ? typeof raw?.doneAt === "string" ? raw.doneAt : now : "",
      createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : now,
      updatedAt: now
    };
  }
  function normalizeLog(raw) {
    const now = nowIso();
    return {
      id: typeof raw?.id === "string" && raw.id ? raw.id : newId("log"),
      date: safeDateKey(raw?.date),
      planId: text(raw?.planId, 80),
      planName: text(raw?.planName, 60) || "",
      items: normalizeItems(raw?.items),
      note: text(raw?.note, 300),
      checkinAt: typeof raw?.checkinAt === "string" ? raw.checkinAt : now
    };
  }
  function normalizeData(raw, options = {}) {
    const data = emptyData();
    if (!raw || typeof raw !== "object") return data;
    data.settings = { locale: normalizePreference(raw.settings && raw.settings.locale) };
    if (Array.isArray(raw.templates)) data.templates = raw.templates.slice(0, 200).map((item) => normalizeTemplate(item, options));
    if (Array.isArray(raw.plans)) data.plans = raw.plans.slice(-3e3).map((item) => normalizePlan(item, options));
    if (Array.isArray(raw.logs)) data.logs = raw.logs.slice(-2e4).map(normalizeLog);
    if (Array.isArray(raw.exercises)) data.exercises = normalizeExercises(raw.exercises);
    if (typeof raw.recoveredFrom === "string" && raw.recoveredFrom !== "") data.recoveredFrom = raw.recoveredFrom;
    return data;
  }
  function normalizeExercises(list) {
    return list.filter((item) => item && typeof item.id === "string").map((item) => ({
      id: item.id,
      name: typeof item.label === "string" ? item.label : String(item.name ?? item.id),
      label: typeof item.label === "string" ? item.label : String(item.name ?? item.id),
      unit: item.unit === "seconds" || item.timed === true ? "seconds" : "reps",
      timed: item.timed === true || item.unit === "seconds"
    }));
  }

  // src/client/api.ts
  function resolveApiPath(baseURI) {
    const hint = baseURI ?? (typeof document !== "undefined" ? document.baseURI : "");
    try {
      const base = new URL(String(hint));
      if (base.protocol !== "http:" && base.protocol !== "https:") return "/dsh-keep-fit-api";
      return base.pathname.replace(/\/+$/, "") + "/dsh-keep-fit-api";
    } catch {
      return "/dsh-keep-fit-api";
    }
  }
  var API_PATH = resolveApiPath();
  var ApiError = class extends Error {
    status;
    payload;
    constructor(message, status, payload) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.payload = payload;
    }
  };
  async function fetchJson(path, body) {
    const options = body === void 0 ? { method: "GET", cache: "no-store" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) };
    const response = await fetch(`${API_PATH}/${path}`, options);
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || payload.ok === false) {
      throw new ApiError(payload && (payload.detail || payload.error) || `${path}: HTTP ${response.status}`, response.status, payload);
    }
    return payload;
  }
  function downloadText(filename, content, mime = "text/markdown;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4e3);
  }

  // src/client/i18n.ts
  var current = "zh-CN";
  function platformLocale() {
    try {
      if (typeof document !== "undefined" && document.documentElement) {
        const lang = document.documentElement.getAttribute("lang");
        if (lang) return resolveLocale(lang);
      }
      if (typeof navigator !== "undefined" && navigator.language) return resolveLocale(navigator.language);
    } catch {
    }
    return "zh-CN";
  }
  function effectiveLocale(preference) {
    if (preference === "zh-CN" || preference === "en") return preference;
    return platformLocale();
  }
  function setLocale(next) {
    current = next;
  }
  function locale() {
    return current;
  }
  function t(text2, params) {
    return tr(current, text2, params);
  }
  function tText(value) {
    return value ? tr(current, value) : value;
  }

  // src/client/store.ts
  function createStore() {
    let cache = { data: emptyData(), loading: false, loaded: false, error: "" };
    let inflight = false;
    const listeners = /* @__PURE__ */ new Set();
    const emit = () => {
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch (error) {
          console.error("[dsh-keep-fit] store listener failed:", error);
        }
      }
    };
    const setState = (patch) => {
      cache = { ...cache, ...patch };
      emit();
    };
    const snapshot = () => cache;
    const refresh = async () => {
      if (inflight) return cache;
      inflight = true;
      setState({ loading: true });
      try {
        const body = await fetchJson("state");
        if (typeof window !== "undefined") window.__keepFitTrace = body;
        const raw = body && body.data || {};
        const data = normalizeData({ ...emptyData(), ...raw, exercises: body.exercises || raw.exercises });
        setLocale(effectiveLocale(data.settings && data.settings.locale));
        setState({ data, loading: false, loaded: true, error: "" });
      } catch (error) {
        setState({ loading: false, error: error.message || String(error) });
      } finally {
        inflight = false;
      }
      return cache;
    };
    const mutate2 = async (path, body = {}, okText = "\u5DF2\u4FDD\u5B58", options = {}) => {
      setState({ error: "" });
      try {
        await fetchJson(path, body);
        if (options.refreshAfter !== false) await refresh();
        return { ok: true, message: okText };
      } catch (error) {
        const message = error.message || String(error);
        setState({ error: message });
        return { ok: false, message };
      }
    };
    return {
      request: fetchJson,
      fetchJson,
      refresh,
      mutate: mutate2,
      snapshot,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      }
    };
  }
  var store = createStore();
  var mutate = (path, body, okText, options) => store.mutate(path, body, okText, options);
  var fetchJson2 = store.fetchJson;
  if (typeof window !== "undefined") {
    const globalWindow = window;
    globalWindow.__keepFitStore = store;
    globalWindow.__keepFitRefresh = () => store.refresh();
    globalWindow.__keepFitDebug = () => store.snapshot();
  }

  // src/client/react-shim.ts
  function host() {
    const react = getReact();
    if (!react) throw new Error("[dsh-keep-fit] \u5BBF\u4E3B React \u8FD8\u672A\u7ED1\u5B9A\uFF08factory \u672A\u6267\u884C\u6216\u6A21\u5757\u8868\u672A\u63D0\u4F9B react\uFF09");
    return react;
  }
  var Fragment = "Fragment";
  function createElement(...args) {
    return host().createElement(...args);
  }
  function cloneElement(...args) {
    return host().cloneElement(...args);
  }
  function isValidElement(...args) {
    return host().isValidElement(...args);
  }
  function createContext(...args) {
    return host().createContext(...args);
  }
  function memo(...args) {
    return host().memo(...args);
  }
  function forwardRef(...args) {
    return host().forwardRef(...args);
  }
  function useCallback(...args) {
    return host().useCallback(...args);
  }
  function useContext(...args) {
    return host().useContext(...args);
  }
  function useDebugValue(...args) {
    return host().useDebugValue(...args);
  }
  function useEffect(...args) {
    return host().useEffect(...args);
  }
  function useId(...args) {
    return host().useId(...args);
  }
  function useLayoutEffect(...args) {
    return host().useLayoutEffect(...args);
  }
  function useMemo(...args) {
    return host().useMemo(...args);
  }
  function useReducer(...args) {
    return host().useReducer(...args);
  }
  function useRef(...args) {
    return host().useRef(...args);
  }
  function useState(...args) {
    return host().useState(...args);
  }
  function useSyncExternalStore(...args) {
    return host().useSyncExternalStore(...args);
  }
  function useTransition(...args) {
    return host().useTransition(...args);
  }
  var React = {
    Fragment,
    createElement,
    cloneElement,
    isValidElement,
    createContext,
    memo,
    forwardRef,
    useCallback,
    useContext,
    useDebugValue,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useReducer,
    useRef,
    useState,
    useSyncExternalStore,
    useTransition,
    version: "host-delegate"
  };
  var react_shim_default = React;

  // src/client/hooks.ts
  var hasHook = (hook) => typeof hook === "function";
  function useHook(name, fallback) {
    const hook = react_shim_default[name];
    if (hasHook(hook)) return hook;
    return fallback;
  }
  function useStateSafe(initial) {
    const hook = useHook("useState");
    if (hook) return hook(initial);
    let value = typeof initial === "function" ? initial() : initial;
    return [
      value,
      (next) => {
        value = typeof next === "function" ? next(value) : next;
      }
    ];
  }
  function useEffectSafe(effect, deps) {
    const hook = useHook("useEffect");
    if (hook) hook(effect, deps);
  }
  function useRefSafe(initial) {
    const hook = useHook("useRef");
    if (hook) return hook(initial);
    return { current: initial };
  }
  var NOTICE_MS = 5e3;
  function useAutoNotice() {
    const [value, setValue] = useStateSafe(null);
    const timer = useRefSafe(null);
    const clear = () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
    useEffectSafe(() => () => clear(), []);
    const show = (next) => {
      clear();
      setValue(next);
      if (next === null) return;
      timer.current = setTimeout(() => {
        timer.current = null;
        setValue(null);
      }, NOTICE_MS);
    };
    return [value, show];
  }
  function useStore() {
    const useSync = useHook("useSyncExternalStore");
    if (useSync) useSync(store.subscribe, store.snapshot, store.snapshot);
    else {
      const [, force] = useStateSafe(0);
      useEffectSafe(() => {
        const off = store.subscribe(() => force((n) => n + 1));
        void store.refresh();
        return off;
      }, []);
    }
    return { ...store, ...store.snapshot() };
  }

  // src/client/logic.ts
  var seq = 0;
  function uid(prefix = "x") {
    seq += 1;
    return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`;
  }
  function exLabel(id) {
    const exercise = EXERCISE_MAP.get(id);
    return exercise ? tText(exercise.label || exercise.name) : id;
  }
  function repsOf(item) {
    if (isTimed(item.exerciseId)) return Math.max(0, Math.round((Number(item.duration) || 0) / 10));
    return Math.max(0, Number(item.reps) || 0);
  }
  function itemSummary(item) {
    const sets = item.sets || 1;
    if (isTimed(item.exerciseId)) return t("{duration} \u79D2 \xD7 {sets} \u7EC4", { duration: item.duration || 0, sets });
    return t("{reps} \u4E2A \xD7 {sets} \u7EC4", { reps: item.reps || 0, sets });
  }
  function itemFeeling(item, done) {
    if (done) return `\xB7 ${tText(item.feeling || t("\u6B63\u5E38"))}`;
    return "";
  }
  function itemTitle(item, done = false) {
    return `${exLabel(item.exerciseId)} ${itemSummary(item)} ${itemFeeling(item, done)}`;
  }
  function planReps(plan) {
    return (plan.items || []).reduce((sum, item) => sum + repsOf(item) * (Number(item.sets) || 1), 0);
  }
  function planDone(plan) {
    return Boolean(plan && (plan.checkedIn || plan.done));
  }
  function blankItem(exerciseId = "pushup") {
    return { id: "", exerciseId, reps: 12, duration: 60, sets: 3, restSeconds: REST_DEFAULT, rest: REST_DEFAULT, feeling: t("\u6B63\u5E38") };
  }

  // src/client/components/basic.ts
  function Msg({ tone = "ok", children }) {
    if (!children) return null;
    return react_shim_default.createElement("div", { className: "kf-msg", "data-tone": tone }, children);
  }
  function Btn(props) {
    const { kind, disabled, title, onClick, children } = props;
    return react_shim_default.createElement("button", { type: "button", className: "kf-btn", "data-kind": kind || "plain", disabled: Boolean(disabled), title, onClick }, children);
  }
  function Field({ label, children }) {
    return react_shim_default.createElement("label", { className: "kf-field" }, react_shim_default.createElement("span", null, label), children);
  }
  function Metric({ label, value, unit }) {
    return react_shim_default.createElement("div", { className: "kf-metric" }, react_shim_default.createElement("span", { className: "kf-muted" }, label), react_shim_default.createElement("b", null, value, unit ? ` ${unit}` : ""));
  }
  function Empty({ children }) {
    return react_shim_default.createElement("div", { className: "kf-empty" }, children);
  }
  function ExerciseSelect({ value, onChange }) {
    return react_shim_default.createElement(
      "select",
      { className: "kf-select", value, onChange: (event) => onChange && onChange(event.target.value) },
      EXERCISES.map((exercise) => react_shim_default.createElement("option", { key: exercise.id, value: exercise.id }, tText(exercise.label)))
    );
  }
  function FeelingSelect({ value, onChange }) {
    const options = FEELINGS.includes(value) ? FEELINGS : [...FEELINGS, value];
    return react_shim_default.createElement(
      "select",
      { className: "kf-select", value, onChange: (event) => onChange && onChange(event.target.value) },
      // option 的 value 仍是中文原值（存盘口径不变），只翻显示文字。
      options.map((feeling) => react_shim_default.createElement("option", { key: feeling, value: feeling }, tText(feeling)))
    );
  }
  function ItemEditor(props) {
    const { item, onChange, onRemove } = props;
    const legacy = item;
    const rest = Number(legacy.restSeconds ?? legacy.rest) || 0;
    const patch = (next) => onChange && onChange({ ...item, ...next });
    return react_shim_default.createElement(
      "div",
      { className: "kf-item" },
      react_shim_default.createElement(Field, { label: t("\u9879\u76EE") }, react_shim_default.createElement(ExerciseSelect, { value: item.exerciseId, onChange: (exerciseId) => patch({ exerciseId }) })),
      isTimed(item.exerciseId) ? react_shim_default.createElement(Field, { label: t("\u6301\u7EED\u65F6\u95F4\uFF08\u79D2\uFF09") }, react_shim_default.createElement("input", { className: "kf-input", type: "number", min: 0, step: 5, value: item.duration ?? 60, onChange: (event) => patch({ duration: Number(event.target.value) }) })) : react_shim_default.createElement(Field, { label: t("\u6B21\u6570\uFF08\u4E2A\uFF09") }, react_shim_default.createElement("input", { className: "kf-input", type: "number", min: 0, step: 1, value: item.reps ?? 12, onChange: (event) => patch({ reps: Number(event.target.value) }) })),
      react_shim_default.createElement(Field, { label: t("\u7EC4\u6570") }, react_shim_default.createElement("input", { className: "kf-input", type: "number", min: 1, step: 1, value: item.sets ?? 3, onChange: (event) => patch({ sets: Number(event.target.value) }) })),
      react_shim_default.createElement(Field, { label: t("\u4F11\u606F\uFF08\u79D2\uFF09") }, react_shim_default.createElement("input", { className: "kf-input", type: "number", min: 0, step: 15, value: rest, onChange: (event) => patch({ restSeconds: Number(event.target.value), rest: Number(event.target.value) }) })),
      react_shim_default.createElement(Field, { label: t("\u8BAD\u7EC3\u611F\u53D7") }, react_shim_default.createElement(FeelingSelect, { value: item.feeling || "\u6B63\u5E38", onChange: (feeling) => patch({ feeling }) })),
      react_shim_default.createElement(Field, { label: " " }, react_shim_default.createElement(Btn, { kind: "danger", onClick: onRemove, title: t("\u5220\u9664\u8FD9\u4E00\u9879") }, t("\u5220\u9664")))
    );
  }
  function MiniBars({ series, label }) {
    const max = Math.max(1, ...series.map((row) => row.value));
    return react_shim_default.createElement(
      "div",
      { className: "kf-chart" },
      label ? react_shim_default.createElement("span", { className: "kf-muted" }, label) : null,
      react_shim_default.createElement(
        // 按月有 28~31 行，超出这个高度就在卡片里滚动，不把整页撑长
        "div",
        { className: "kf-list kf-bar-scroll" },
        series.map(
          (row) => react_shim_default.createElement(
            "div",
            { key: row.label, className: "kf-bar-row" },
            react_shim_default.createElement("span", { className: "kf-bar-label", title: row.label }, row.label),
            react_shim_default.createElement("span", { className: "kf-bar-track" }, react_shim_default.createElement("span", { className: "kf-bar-fill", style: { width: `${Math.round(row.value / max * 100)}%` } })),
            react_shim_default.createElement("span", { className: "kf-bar-value", title: row.title || `${row.label}: ${row.value}` }, String(row.value))
          )
        )
      )
    );
  }

  // src/client/views/HistoryView.ts
  function logItems(log) {
    return (log.items || []).map((item) => itemTitle(item, true));
  }
  function itemsReps(log) {
    return (log.items || []).reduce((sum, item) => {
      const exercise = EXERCISE_MAP.get(item.exerciseId);
      const base = exercise && exercise.timed ? Math.round((Number(item.duration) || 0) / 10) : Number(item.reps) || 0;
      return sum + base * (Number(item.sets) || 1);
    }, 0);
  }
  function HistoryView(props) {
    const { data, onChanged, fetchJson: fetchJson3, mutate: mutate2 } = props;
    const [confirming, setConfirming] = useStateSafe(false);
    const [busy, setBusy] = useStateSafe(false);
    const [message, setMessage] = useAutoNotice();
    const [clearedAt, setClearedAt] = useStateSafe(0);
    const logs = clearedAt ? [] : data.logs || [];
    const clearHistory = async () => {
      if (!mutate2) {
        setMessage({ tone: "err", text: t("\u6570\u636E\u63A5\u53E3\u672A\u5C31\u7EEA") });
        return;
      }
      setBusy(true);
      try {
        const result = await mutate2("history.clear", {}, t("\u5DF2\u6E05\u7A7A\u5386\u53F2\u8BB0\u5F55"));
        if (result.ok) {
          setClearedAt(Date.now());
          setMessage({ tone: "ok", text: t("\u5386\u53F2\u8BB0\u5F55\u548C\u7EDF\u8BA1\u5DF2\u7ECF\u4E00\u8D77\u6E05\u7A7A") });
          setConfirming(false);
          if (onChanged) onChanged();
        } else {
          setMessage({ tone: "err", text: result.message });
        }
      } finally {
        setBusy(false);
      }
    };
    const revealFile = async () => {
      if (!fetchJson3) {
        setMessage({ tone: "err", text: t("\u6570\u636E\u63A5\u53E3\u672A\u5C31\u7EEA") });
        return;
      }
      setBusy(true);
      try {
        const payload = await fetchJson3("data.reveal", {});
        if (payload.launched !== true) throw new Error(payload.error || t("\u6CA1\u80FD\u542F\u52A8\u6587\u4EF6\u7BA1\u7406\u5668"));
        setMessage({ tone: "ok", text: t("\u5DF2\u5728\u6587\u4EF6\u7BA1\u7406\u5668\u4E2D\u6253\u5F00\u6240\u5728\u76EE\u5F55\u5E76\u9009\u4E2D dsh-keep-fit.json\uFF1A{path}", { path: payload.path || "" }) });
      } catch (error) {
        setMessage({ tone: "err", text: t("\u6253\u5F00\u6587\u4EF6\u5931\u8D25\uFF1A{msg}", { msg: error.message || String(error) }) });
      } finally {
        setBusy(false);
      }
    };
    const empty = logs.length === 0;
    return react_shim_default.createElement(
      "div",
      { className: "kf-list" },
      react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        react_shim_default.createElement(
          "div",
          { className: "kf-row kf-row-between" },
          react_shim_default.createElement("b", null, t("\u8BAD\u7EC3\u5386\u53F2 \uFF08{n}\uFF09", { n: logs.length })),
          react_shim_default.createElement(
            "span",
            { className: "kf-row" },
            react_shim_default.createElement(Btn, { disabled: busy, onClick: () => void revealFile(), title: t("\u5728\u6587\u4EF6\u7BA1\u7406\u5668\u4E2D\u5B9A\u4F4D dsh-keep-fit.json") }, t("\u6253\u5F00\u6587\u4EF6")),
            confirming ? react_shim_default.createElement(Btn, { kind: "danger", disabled: busy, onClick: () => void clearHistory() }, t("\u786E\u8BA4\u6E05\u7A7A")) : react_shim_default.createElement(Btn, { kind: "danger", disabled: busy || empty, onClick: () => setConfirming(true) }, t("\u5220\u9664\u5386\u53F2")),
            confirming ? react_shim_default.createElement(Btn, { onClick: () => setConfirming(false) }, t("\u53D6\u6D88")) : null
          )
        ),
        react_shim_default.createElement(Msg, { tone: message ? message.tone : "ok" }, message ? message.text : ""),
        confirming ? react_shim_default.createElement("div", { className: "kf-hint" }, t("\u5C06\u5220\u9664\u6240\u6709\u5386\u53F2\u8BAD\u7EC3\u8BB0\u5F55\uFF08\u5305\u62EC\u5DF2\u6253\u5361\u548C\u672A\u6253\u5361\u7684\u8BA1\u5212\u8BB0\u5F55\uFF09\uFF0C\u7EDF\u8BA1\u6570\u5B57\u4F1A\u540C\u6B65\u5F52\u96F6\uFF1B\u8BA1\u5212\u6A21\u677F\u4E0D\u53D7\u5F71\u54CD\u3002")) : null,
        empty ? react_shim_default.createElement(Empty, null, t("\u8FD8\u6CA1\u6709\u8BAD\u7EC3\u8BB0\u5F55\uFF0C\u53BB\u300C\u4ECA\u65E5\u8BA1\u5212\u300D\u6253\u5361\u4E00\u6B21\u770B\u770B")) : react_shim_default.createElement(
          "div",
          { className: "kf-list" },
          logs.slice().sort((left, right) => String(right.date || "").localeCompare(String(left.date || ""))).map(
            (log) => react_shim_default.createElement(
              "div",
              { key: log.id || `${log.date}-${log.planId}`, className: "kf-card", style: { gap: "6px" } },
              // 左边「计划日期 + 计划名称」，右边写「打卡时间 HH:mm」
              react_shim_default.createElement(
                "div",
                { className: "kf-row kf-row-between" },
                react_shim_default.createElement("b", null, `${log.date || dateKey()} ${log.planName || t("\u8BAD\u7EC3")}`),
                react_shim_default.createElement("span", { className: "kf-muted" }, log.checkinAt ? t("\u6253\u5361\u65F6\u95F4 {time}", { time: formatTime(log.checkinAt) }) : "")
              ),
              react_shim_default.createElement(
                "div",
                { className: "kf-row" },
                logItems(log).map((title, index) => react_shim_default.createElement("span", { key: `${title}-${index}`, className: "kf-pill" }, title))
              ),
              react_shim_default.createElement("span", { className: "kf-muted" }, t("\u5408\u8BA1\u7EA6 {n} \u4E2A\u5F53\u91CF", { n: itemsReps(log) }))
            )
          )
        )
      )
    );
  }

  // src/client/components/PluginHeader.ts
  var ICON_GITHUB = "M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.87-.01-1.7-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.63.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 2.5-.34c.85 0 1.71.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2z";
  var ICON_REFRESH = "M12 5V2L8 6l4 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z";
  function SvgIcon(props) {
    const size = props.size || 16;
    return react_shim_default.createElement(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "currentColor",
        "aria-hidden": "true",
        focusable: "false",
        className: props.spin ? "kf-spin" : void 0
      },
      react_shim_default.createElement("path", { d: props.path })
    );
  }
  function PluginHeader(props) {
    const [meta, setMeta] = useStateSafe(null);
    const [about, setAbout] = useStateSafe(false);
    const [checking, setChecking] = useStateSafe(false);
    const [result, setResult] = useAutoNotice();
    const [failed, setFailed] = useAutoNotice();
    useEffectSafe(() => {
      let alive = true;
      const load = async () => {
        if (!props.fetchJson) return;
        try {
          const payload = await props.fetchJson("plugin.info");
          if (alive && payload && payload.meta) setMeta(payload.meta);
        } catch {
        }
      };
      void load();
      return () => {
        alive = false;
      };
    }, [props.fetchJson]);
    const check = async () => {
      if (!props.fetchJson || checking) return;
      setChecking(true);
      setFailed(null);
      try {
        const payload = await props.fetchJson("update.check");
        setResult(payload);
      } catch (error) {
        setFailed(String(error && error.message || error));
      } finally {
        setChecking(false);
      }
    };
    const repo = meta && meta.repository ? meta.repository : "";
    const repoUrl = repo ? `https://github.com/${repo}` : "https://github.com/Langdex/dsh-keep-fit";
    const pkg = meta && meta.name ? meta.name : "";
    return react_shim_default.createElement(
      "div",
      { className: "kf-head" },
      react_shim_default.createElement(
        "div",
        { className: "kf-headline" },
        props.icon ? react_shim_default.createElement("span", { className: "kf-logo" }, props.icon) : null,
        react_shim_default.createElement("h2", { className: "kf-title" }, props.title),
        meta ? react_shim_default.createElement("span", { className: "kf-badge" }, `v${meta.version}`) : null,
        pkg ? react_shim_default.createElement(
          "button",
          {
            type: "button",
            className: "kf-pkg",
            title: t("\u67E5\u770B\u63D2\u4EF6\u8BE6\u60C5"),
            onClick: () => setAbout(true)
          },
          pkg
        ) : null,
        react_shim_default.createElement(
          "div",
          { className: "kf-headline-actions" },
          // 语言切换放在最左，跟右侧「刷新 / 仓库」两个图标分开放，避免误点。
          props.onToggleLocale ? react_shim_default.createElement(
            "button",
            {
              type: "button",
              className: "kf-iconbtn kf-langbtn",
              title: t("\u5207\u6362\u754C\u9762\u8BED\u8A00"),
              "aria-label": t("\u5207\u6362\u754C\u9762\u8BED\u8A00"),
              onClick: () => {
                if (props.onToggleLocale) props.onToggleLocale();
              }
            },
            props.localeLabel || "EN"
          ) : null,
          react_shim_default.createElement(
            "button",
            { type: "button", className: "kf-iconbtn", title: t("\u68C0\u67E5\u66F4\u65B0"), "aria-label": t("\u68C0\u67E5\u66F4\u65B0"), disabled: checking, onClick: () => void check() },
            react_shim_default.createElement(SvgIcon, { path: ICON_REFRESH, spin: checking })
          ),
          react_shim_default.createElement(
            "a",
            { className: "kf-iconbtn", title: t("\u6253\u5F00 GitHub \u4ED3\u5E93"), "aria-label": t("\u6253\u5F00 GitHub \u4ED3\u5E93"), href: repoUrl, target: "_blank", rel: "noreferrer noopener" },
            react_shim_default.createElement(SvgIcon, { path: ICON_GITHUB })
          )
        )
      ),
      props.subtitle ? react_shim_default.createElement("span", { className: "kf-sub" }, props.subtitle) : null,
      result ? react_shim_default.createElement(
        "div",
        { className: "kf-update", "data-tone": result.error ? "warn" : result.hasUpdate ? "new" : "ok" },
        result.error ? t("\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A{msg}", { msg: result.error }) : !result.latest ? t("\u4ED3\u5E93\u8FD8\u6CA1\u6709\u53D1\u5E03\u7248\u672C\uFF08\u6CA1\u6709 tag\uFF09") : result.hasUpdate ? t("\u53D1\u73B0\u65B0\u7248\u672C v{latest}\uFF08\u5F53\u524D v{current}\uFF09\xB7 \u53BB Releases \u4E0B\u8F7D", { latest: result.latest, current: result.current }) : t("\u5DF2\u662F\u6700\u65B0\u7248\u672C v{current}", { current: result.current }),
        result.hasUpdate && result.url ? react_shim_default.createElement("a", { className: "kf-link", href: result.url, target: "_blank", rel: "noreferrer noopener" }, t("\u6253\u5F00 Releases")) : null,
        react_shim_default.createElement(
          "button",
          {
            type: "button",
            className: "kf-link",
            onClick: () => setResult(null)
          },
          t("\u5173\u95ED")
        )
      ) : null,
      failed ? react_shim_default.createElement("div", { className: "kf-update", "data-tone": "warn" }, t("\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A{msg}", { msg: failed })) : null,
      about && meta ? react_shim_default.createElement(AboutDialog, { meta, icon: props.icon, title: props.title, onClose: () => setAbout(false) }) : null
    );
  }
  function AboutDialog(props) {
    const { meta } = props;
    useEffectSafe(() => {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
      const onKeyDown = (event) => {
        if (event.key === "Escape" || event.key === "Esc") {
          event.preventDefault();
          props.onClose();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [props.onClose]);
    const rows = [
      [t("\u5305\u540D"), react_shim_default.createElement("code", { className: "kf-mono" }, meta.name)],
      [
        t("GitHub \u4ED3\u5E93"),
        react_shim_default.createElement(
          "a",
          { className: "kf-link", href: `https://github.com/${meta.repository}`, target: "_blank", rel: "noreferrer noopener" },
          meta.repository
        )
      ],
      [t("\u7248\u672C"), `v${meta.version}`],
      [t("\u8BB8\u53EF"), meta.license]
    ];
    return react_shim_default.createElement(
      "div",
      { className: "kf-mask", onClick: () => props.onClose(), role: "presentation" },
      react_shim_default.createElement(
        "div",
        { className: "kf-about", role: "dialog", "aria-label": t("\u5173\u4E8E"), onClick: (event) => event.stopPropagation() },
        react_shim_default.createElement(
          "div",
          { className: "kf-about-head" },
          react_shim_default.createElement("span", {}, t("\u5173\u4E8E")),
          react_shim_default.createElement("button", { type: "button", className: "kf-about-close", "aria-label": t("\u5173\u95ED"), onClick: () => props.onClose() }, "\xD7")
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-about-body" },
          props.icon ? react_shim_default.createElement("span", { className: "kf-about-logo" }, props.icon) : null,
          react_shim_default.createElement("div", { className: "kf-about-name" }, props.title),
          react_shim_default.createElement("span", { className: "kf-badge" }, `v${meta.version}`),
          // 描述来自 package.json（数据，不是界面写死的文案），过一遍 tText：词条里有就翻，没有就照原样显示
          meta.description ? react_shim_default.createElement("p", { className: "kf-about-desc" }, tText(meta.description)) : null,
          react_shim_default.createElement(
            "dl",
            { className: "kf-about-list" },
            rows.map(
              (row) => react_shim_default.createElement(
                "div",
                { className: "kf-about-row", key: row[0] },
                react_shim_default.createElement("dt", {}, row[0]),
                react_shim_default.createElement("dd", {}, row[1])
              )
            )
          )
        )
      )
    );
  }

  // src/client/styles.ts
  var CSS = `
.kf-entry {
  /* \u4FA7\u680F\u5165\u53E3\u4E0D\u518D\u81EA\u5E26\u6309\u94AE\uFF1A\u8FD9\u4E00\u5C42\u53EA\u8D1F\u8D23\u628A 16\xD716 \u7684\u56FE\u6807\u5C45\u4E2D\u3002 */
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
/* \u6309\u6708 28~31 \u5929\uFF1A\u5217\u8868\u8D85\u8FC7\u8FD9\u4E2A\u9AD8\u5EA6\u5C31\u6EDA\u52A8\uFF0C\u5361\u7247\u672C\u8EAB\u4E0D\u518D\u53D8\u957F */
.kf-bar-scroll { max-height: 320px; overflow-y: auto; padding-right: 6px; scrollbar-width: thin; }
.kf-bar-row { display: grid; grid-template-columns: 90px 1fr 64px; gap: 8px; align-items: center; font-size: 12px; }
.kf-bar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* track \u662F grid item\uFF0C\u4F1A\u88AB\u5757\u5316\uFF1B\u91CC\u9762\u7684 fill \u662F\u666E\u901A span\uFF0C\u5FC5\u987B\u663E\u5F0F display:block\uFF0C
   \u5426\u5219 inline \u5143\u7D20\u4E0A\u7684 width/height \u76F4\u63A5\u88AB\u5FFD\u7565\u2014\u2014\u6A2A\u5411\u6761\u5F62\u56FE\u5C31\u53EA\u5269\u4E00\u6761\u7A7A\u69FD\u3002 */
.kf-bar-track { display: block; height: 10px; border-radius: 999px; background: rgba(128, 128, 128, 0.2); overflow: hidden; }
.kf-bar-fill { display: block; height: 100%; border-radius: 999px; background: rgba(64, 120, 240, 0.75); }
.kf-bar-value { text-align: right; opacity: 0.75; }
.kf-split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 900px) {
  .kf-split { grid-template-columns: minmax(0, 1fr); }
  .kf-item { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
/* \u7EDF\u8BA1\u9875\u8868\u5934\uFF1A2\xD72 \u7F51\u683C\uFF08\u5DE6\u5217\u5207\u6362\u6807\u7B7E\u3001\u53F3\u5217\u57FA\u51C6\u65E5\u4E0E\u5BFC\u51FA\uFF09\uFF0C\u540C\u4E00\u884C\u5171\u4EAB\u884C\u9AD8\uFF0C\u5DE6\u53F3\u6C34\u5E73\u5BF9\u9F50 */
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
 * \u6BCF\u4E00\u683C\u5148\u6309\u5185\u5BB9\u5BBD\u5EA6\u6536\u7F29\uFF08\u5206\u5272\u7EBF\u624D\u53EA\u753B\u5728\u81EA\u5DF1\u90A3\u6BB5\u5185\u5BB9\u4E0B\u9762\uFF09\uFF0C\u5E76\u6E05\u6389 .kf-tabs \u81EA\u5E26\u7684\u8FB9\u7EBF\u4E0E\u5185\u8FB9\u8DDD\u3002
 * \u6CE8\u610F\uFF1A\u8FD9\u91CC\u5FC5\u987B\u7528 .kf-stats-top > *\uFF08\u6743\u91CD 0,1,0\uFF09\uFF0C\u4E0D\u80FD\u518D\u5199 .kf-stats-top .kf-tabs\u2014\u2014
 * \u540E\u8005\u4E0E nth-child \u89C4\u5219\u540C\u6743\u91CD\u5374\u66F4\u9760\u540E\uFF0C\u4F1A\u628A\u5DE6\u4FA7\u90A3\u6761\u5206\u5272\u7EBF\u4E00\u8D77\u62B9\u6389\u3002\u53E6\u5916\u672C\u6587\u4EF6\u662F\u6A21\u677F\u5B57\u7B26\u4E32\uFF0C
 * CSS \u6CE8\u91CA\u91CC\u51FA\u73B0\u53CD\u5F15\u53F7\u4F1A\u76F4\u63A5\u622A\u65AD\u6A21\u677F\uFF0C\u7C7B\u578B\u68C0\u67E5\u4F1A\u62A5 Expression expected\u3002
 */
.kf-stats-top > * { justify-self: start; border-bottom: 0; padding-bottom: 0; }
.kf-stats-top > :nth-child(even) { justify-self: end; }
/* \u7B2C\u4E00\u884C\u5DE6\u53F3\u5404\u4E00\u6761\u5206\u5272\u7EBF\uFF08\u5DE6\u5728\u6807\u7B7E\u4E0B\u3001\u53F3\u5728\u57FA\u51C6\u65E5\u4E0B\uFF09\uFF0C\u7B2C\u4E8C\u884C\u4E0D\u753B */
.kf-stats-top > :nth-child(-n + 2) {
  align-self: stretch;
  border-bottom: 1px solid rgba(128, 128, 128, 0.28);
  padding-bottom: 8px;
}
/* \u6807\u7B7E\u7EC4\u5728\u7F51\u683C\u91CC\u4E0D\u753B\u8FB9\u7EBF\uFF0C\u4F46\u6309\u94AE\u8981\u5C45\u4E2D\uFF0C\u907F\u514D\u88AB\u62C9\u4F38\u5F97\u6BD4\u4E0B\u4E00\u884C\u9AD8 */
.kf-stats-top .kf-tabs { align-items: center; }
.kf-anchor-end { justify-content: flex-end; }
.kf-anchor { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
`;
  var STYLE_MARK = "data-dsh-keep-fit";
  function useStyle() {
    if (typeof document === "undefined" || !document.head) return;
    const selector = `style[${STYLE_MARK}]`;
    const existing = typeof document.querySelector === "function" ? document.querySelector(selector) : null;
    if (existing) {
      if (existing.textContent !== CSS) existing.textContent = CSS;
      return;
    }
    const style = document.createElement("style");
    style.setAttribute(STYLE_MARK, "true");
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  // src/client/views/TodayView.ts
  function emptyDraft() {
    return { id: "", date: dateKey(), name: "", note: "", templateId: "", done: false, doneAt: "", createdAt: "", updatedAt: "", items: [blankItem()] };
  }
  function TodayView(props) {
    const { data, onSaved, savePlan } = props;
    const today = dateKey();
    const [draft, setDraft] = useStateSafe(emptyDraft);
    const [message, setMessage] = useAutoNotice();
    const [busy, setBusy] = useStateSafe(false);
    const plans = (data.plans || []).filter((plan) => plan.date === today);
    const templates = data.templates || [];
    const call = async (path, body, okText) => {
      if (!savePlan) return { ok: false, message: t("\u6570\u636E\u63A5\u53E3\u672A\u5C31\u7EEA") };
      setBusy(true);
      try {
        const result = await savePlan(path, body, okText);
        setMessage({ tone: result.ok ? "ok" : "err", text: result.message });
        if (result.ok && onSaved) onSaved(result);
        return result;
      } finally {
        setBusy(false);
      }
    };
    const patchItem = (index, next) => {
      const items = draft.items.slice();
      items[index] = next;
      setDraft({ ...draft, items });
    };
    const removeItem = (index) => {
      const items = draft.items.slice();
      items.splice(index, 1);
      setDraft({ ...draft, items: items.length ? items : [blankItem()] });
    };
    const save = async () => {
      const name = (draft.name || "").trim() || t("\u4ECA\u65E5\u8BAD\u7EC3");
      const plan = { ...draft, id: draft.id || uid("plan"), date: draft.date || today, name, items: draft.items.length ? draft.items : [blankItem()] };
      plan.items = plan.items.map((item) => ({ ...item, id: item.id || uid("item"), restSeconds: Number(item.restSeconds ?? item.rest) || REST_DEFAULT }));
      const result = await call("plan.save", { plan }, t("\u5DF2\u4FDD\u5B58\u300C{name}\u300D", { name }));
      if (result.ok) setDraft(emptyDraft());
    };
    const removePlan = async (plan) => {
      if (!savePlan) {
        setMessage({ tone: "err", text: t("\u6570\u636E\u63A5\u53E3\u672A\u5C31\u7EEA") });
        return;
      }
      const hadLog = planDone(plan);
      const name = plan.name || t("\u8BAD\u7EC3");
      setBusy(true);
      try {
        const result = await savePlan(
          "plan.delete",
          { id: plan.id },
          hadLog ? t("\u5DF2\u5220\u9664\u300C{name}\u300D\uFF0C\u8FDE\u5B83\u7684 1 \u6761\u6253\u5361\u8BB0\u5F55\u4E00\u8D77\u6E05\u6389", { name }) : t("\u5DF2\u5220\u9664\u8BE5\u8BA1\u5212")
        );
        setMessage({ tone: result.ok ? "ok" : "err", text: result.message });
        if (result.ok && onSaved) onSaved(result);
      } finally {
        setBusy(false);
      }
    };
    const useTemplate = (template) => {
      setDraft({
        id: "",
        date: today,
        name: template.name || t("\u4ECA\u65E5\u8BAD\u7EC3"),
        note: template.note || "",
        templateId: template.id || "",
        done: false,
        doneAt: "",
        createdAt: "",
        updatedAt: "",
        items: (template.items || []).map((item) => ({ ...item, id: uid("item") }))
      });
      setMessage({ tone: "ok", text: t("\u5DF2\u5957\u7528\u6A21\u677F\u300C{name}\u300D\uFF0C\u786E\u8BA4\u540E\u70B9\u4FDD\u5B58", { name: template.name }) });
    };
    return react_shim_default.createElement(
      "div",
      { className: "kf-list" },
      react_shim_default.createElement(Msg, { tone: message ? message.tone : "ok" }, message ? message.text : ""),
      // 今天的计划列表
      react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        react_shim_default.createElement(
          "div",
          { className: "kf-row kf-row-between" },
          react_shim_default.createElement("b", null, t("\u4ECA\u5929\uFF08{date}\uFF09", { date: today })),
          react_shim_default.createElement("span", { className: "kf-muted" }, t("\u5171 {n} \u6761", { n: plans.length }))
        ),
        plans.length === 0 ? react_shim_default.createElement(Empty, null, t("\u4ECA\u5929\u8FD8\u6CA1\u6709\u8BAD\u7EC3\u8BA1\u5212\uFF0C\u5148\u5728\u4E0B\u9762\u65B0\u5EFA\u4E00\u6761")) : react_shim_default.createElement(
          "div",
          { className: "kf-list" },
          plans.map(
            (plan) => react_shim_default.createElement(
              "div",
              { key: plan.id || plan.name, className: "kf-card", style: { gap: "6px" } },
              react_shim_default.createElement(
                "div",
                { className: "kf-row kf-row-between" },
                react_shim_default.createElement("b", null, plan.name || t("\u672A\u547D\u540D\u8BAD\u7EC3")),
                react_shim_default.createElement(
                  "span",
                  { className: "kf-row" },
                  react_shim_default.createElement("span", { className: "kf-pill" }, planDone(plan) ? t("\u5DF2\u6253\u5361") : t("\u672A\u6253\u5361")),
                  react_shim_default.createElement(
                    "span",
                    { className: "kf-pill", title: t("\u8BA1\u65F6\u9879\u76EE\uFF08\u5E73\u677F\u652F\u6491\uFF09\u6309 10 \u79D2 \u2248 1 \u4E2A\u5F53\u91CF\u6298\u7B97") },
                    t("{n} \u4E2A\u5F53\u91CF", { n: planReps(plan) })
                  )
                )
              ),
              react_shim_default.createElement(
                "div",
                { className: "kf-row" },
                (plan.items || []).map(
                  (item, index) => react_shim_default.createElement(
                    "span",
                    { key: `${item.id || index}`, className: "kf-pill", title: `${itemTitle(item, planDone(plan))}` },
                    itemTitle(item, planDone(plan))
                  )
                )
              ),
              plan.note ? react_shim_default.createElement("div", { className: "kf-muted" }, plan.note) : null,
              react_shim_default.createElement(
                "div",
                { className: "kf-row" },
                planDone(plan) ? react_shim_default.createElement(Btn, { disabled: busy, onClick: () => void call("plan.cancel", { id: plan.id }, t("\u5DF2\u64A4\u9500\u6253\u5361")) }, t("\u64A4\u9500\u6253\u5361")) : react_shim_default.createElement(
                  Btn,
                  {
                    kind: "primary",
                    disabled: busy,
                    onClick: () => void call("plan.checkin", { id: plan.id }, t("\u5DF2\u5B8C\u6210\u300C{name}\u300D\uFF0C\u5DF2\u6253\u5361", { name: plan.name || t("\u8BAD\u7EC3") }))
                  },
                  t("\u6253\u5361")
                ),
                react_shim_default.createElement(Btn, { onClick: () => setDraft({ ...plan, items: (plan.items || []).map((item) => ({ ...item })) }) }, t("\u7F16\u8F91")),
                react_shim_default.createElement(Btn, { kind: "danger", disabled: busy, onClick: () => void removePlan(plan) }, t("\u5220\u9664"))
              )
            )
          )
        )
      ),
      // 新建 / 编辑表单
      react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        react_shim_default.createElement(
          "div",
          { className: "kf-row kf-row-between" },
          react_shim_default.createElement("b", null, draft.id ? t("\u7F16\u8F91\u8BAD\u7EC3\u8BA1\u5212") : t("\u65B0\u5EFA\u8BAD\u7EC3\u8BA1\u5212")),
          templates.length ? react_shim_default.createElement("span", { className: "kf-muted" }, t("\u53EF\u4ECE\u6A21\u677F\u5957\u7528\uFF1A") + templates.map((template) => template.name).join("\u3001")) : null
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-row" },
          react_shim_default.createElement(
            Field,
            { label: t("\u540D\u79F0") },
            react_shim_default.createElement("input", {
              className: "kf-input",
              placeholder: t("\u4F8B\u5982\uFF1A\u6668\u7EC3\u3001\u80F8\u817F\u65E5"),
              value: draft.name,
              onChange: (event) => setDraft({ ...draft, name: event.target.value })
            })
          )
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-list" },
          draft.items.map((item, index) => react_shim_default.createElement(ItemEditor, { key: `${item.id || "new"}-${index}`, item, onChange: (next) => patchItem(index, next), onRemove: () => removeItem(index) }))
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-row" },
          react_shim_default.createElement(Btn, { onClick: () => setDraft({ ...draft, items: [...draft.items, blankItem()] }) }, t("\uFF0B \u6DFB\u52A0\u8BAD\u7EC3\u9879\u76EE")),
          react_shim_default.createElement(Btn, { kind: "primary", disabled: busy, onClick: () => void save() }, draft.id ? t("\u4FDD\u5B58\u4FEE\u6539") : t("\u4FDD\u5B58\u8BA1\u5212")),
          draft.id ? react_shim_default.createElement(Btn, { onClick: () => setDraft(emptyDraft()) }, t("\u53D6\u6D88\u7F16\u8F91")) : null,
          templates.length ? react_shim_default.createElement("span", { className: "kf-grow" }) : null,
          templates.map((template) => react_shim_default.createElement(Btn, { key: template.id, onClick: () => useTemplate(template) }, t("\u5957\u7528\u300C{name}\u300D", { name: template.name })))
        )
      )
    );
  }

  // src/client/views/TemplatesView.ts
  function emptyTemplate() {
    return { id: "", name: "", note: "", createdAt: "", updatedAt: "", items: [blankItem()] };
  }
  function TemplatesView(props) {
    const { data, saveTemplate } = props;
    const [draft, setDraft] = useStateSafe(emptyTemplate);
    const [message, setMessage] = useAutoNotice();
    const [busy, setBusy] = useStateSafe(false);
    const templates = data.templates || [];
    const call = async (path, body, okText) => {
      if (!saveTemplate) return;
      setBusy(true);
      try {
        const result = await saveTemplate(path, body, okText);
        setMessage({ tone: result.ok ? "ok" : "err", text: result.message });
        if (result.ok) setDraft(emptyTemplate());
      } finally {
        setBusy(false);
      }
    };
    const patchItem = (index, next) => {
      const items = draft.items.slice();
      items[index] = next;
      setDraft({ ...draft, items });
    };
    const save = () => {
      const name = (draft.name || "").trim();
      if (!name) {
        setMessage({ tone: "err", text: t("\u6A21\u677F\u9700\u8981\u4E00\u4E2A\u540D\u5B57") });
        return;
      }
      const template = {
        ...draft,
        id: draft.id || uid("tpl"),
        name,
        items: (draft.items.length ? draft.items : [blankItem()]).map((item) => ({ ...item, id: item.id || uid("item"), restSeconds: Number(item.restSeconds ?? item.rest) || REST_DEFAULT }))
      };
      void call("template.save", { template }, t("\u5DF2\u4FDD\u5B58\u6A21\u677F\u300C{name}\u300D", { name }));
    };
    return react_shim_default.createElement(
      "div",
      { className: "kf-list" },
      react_shim_default.createElement(Msg, { tone: message ? message.tone : "ok" }, message ? message.text : ""),
      react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        react_shim_default.createElement("b", null, t("\u5DF2\u6709\u6A21\u677F\uFF08{n}\uFF09", { n: templates.length })),
        templates.length === 0 ? react_shim_default.createElement(Empty, null, t("\u8FD8\u6CA1\u6709\u6A21\u677F\uFF0C\u628A\u5E38\u7528\u7EC4\u5408\u5B58\u4E0B\u6765\uFF0C\u4E4B\u540E\u4E00\u70B9\u5C31\u80FD\u5957\u7528")) : react_shim_default.createElement(
          "div",
          { className: "kf-list" },
          templates.map(
            (template) => react_shim_default.createElement(
              "div",
              { key: template.id, className: "kf-card", style: { gap: "6px" } },
              react_shim_default.createElement(
                "div",
                { className: "kf-row kf-row-between" },
                react_shim_default.createElement("b", null, template.name || t("\u672A\u547D\u540D\u6A21\u677F")),
                react_shim_default.createElement(
                  "span",
                  { className: "kf-pill", title: t("\u8BA1\u65F6\u9879\u76EE\uFF08\u5E73\u677F\u652F\u6491\uFF09\u6309 10 \u79D2 \u2248 1 \u4E2A\u5F53\u91CF\u6298\u7B97") },
                  t("{n} \u4E2A\u5F53\u91CF", { n: planReps(template) })
                )
              ),
              react_shim_default.createElement(
                "div",
                { className: "kf-row" },
                (template.items || []).map((item, index) => react_shim_default.createElement("span", { key: `${item.id || index}`, className: "kf-pill" }, itemTitle(item)))
              ),
              react_shim_default.createElement(
                "div",
                { className: "kf-row" },
                react_shim_default.createElement(Btn, { onClick: () => setDraft({ ...template, items: (template.items || []).map((item) => ({ ...item })) }) }, t("\u7F16\u8F91")),
                react_shim_default.createElement(Btn, { kind: "danger", disabled: busy, onClick: () => void call("template.delete", { id: template.id }, t("\u5DF2\u5220\u9664\u8BE5\u6A21\u677F")) }, t("\u5220\u9664"))
              )
            )
          )
        )
      ),
      react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        react_shim_default.createElement("b", null, draft.id ? t("\u7F16\u8F91\u6A21\u677F") : t("\u65B0\u5EFA\u6A21\u677F")),
        react_shim_default.createElement(
          "div",
          { className: "kf-row" },
          react_shim_default.createElement(
            Field,
            { label: t("\u540D\u79F0") },
            react_shim_default.createElement("input", {
              className: "kf-input",
              placeholder: t("\u4F8B\u5982\uFF1A\u6668\u7EC3\u4E09\u4EF6\u5957"),
              value: draft.name,
              onChange: (event) => setDraft({ ...draft, name: event.target.value })
            })
          )
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-list" },
          draft.items.map(
            (item, index) => react_shim_default.createElement(ItemEditor, {
              key: `${item.id || "new"}-${index}`,
              item,
              onChange: (next) => patchItem(index, next),
              onRemove: () => {
                const items = draft.items.slice();
                items.splice(index, 1);
                setDraft({ ...draft, items: items.length ? items : [blankItem()] });
              }
            })
          )
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-row" },
          react_shim_default.createElement(Btn, { onClick: () => setDraft({ ...draft, items: [...draft.items, blankItem()] }) }, t("\uFF0B \u6DFB\u52A0\u8BAD\u7EC3\u9879\u76EE")),
          react_shim_default.createElement(Btn, { kind: "primary", disabled: busy, onClick: save }, draft.id ? t("\u4FDD\u5B58\u4FEE\u6539") : t("\u4FDD\u5B58\u6A21\u677F")),
          draft.id ? react_shim_default.createElement(Btn, { onClick: () => setDraft(emptyTemplate()) }, t("\u53D6\u6D88\u7F16\u8F91")) : null
        )
      )
    );
  }

  // src/client/stats.ts
  function lastDayOfMonth(anchor) {
    const [year, month] = anchor.split("-").map((part) => Number(part));
    const last = new Date(Date.UTC(year, month, 0));
    return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, "0")}-${String(last.getUTCDate()).padStart(2, "0")}`;
  }
  function dayList(from, to) {
    const days = [];
    for (let guard = 0, cursor = from; guard < 400 && cursor <= to; guard += 1) {
      days.push(cursor);
      cursor = shiftKey(cursor, 1);
    }
    return days;
  }
  function addLog(byDay, byExercise, log) {
    const day = byDay.get(String(log.date || ""));
    for (const item of log.items || []) {
      const sets = Number(item.sets) || 0;
      const reps = repsOf(item) * sets;
      for (const target of [byExercise, day].filter(Boolean)) {
        const entry2 = target.get(item.exerciseId) || { times: 0, sets: 0, reps: 0 };
        entry2.times += 1;
        entry2.sets += sets;
        entry2.reps += reps;
        target.set(item.exerciseId, entry2);
      }
    }
  }
  function buildStats(data, scope = "week", anchor = dateKey(), scopeByExercise = false) {
    const safeAnchor = anchor || dateKey();
    let from = safeAnchor;
    let to = safeAnchor;
    if (scope === "week") {
      from = weekStart(safeAnchor);
      to = shiftKey(from, 6);
    } else if (scope === "month") {
      from = startOfMonth(safeAnchor);
      to = lastDayOfMonth(safeAnchor);
    }
    const days = dayList(from, to);
    const byDay = /* @__PURE__ */ new Map();
    for (const day of days) byDay.set(day, /* @__PURE__ */ new Map());
    const byExercise = /* @__PURE__ */ new Map();
    const matched = [];
    for (const log of data.logs || []) {
      if (!byDay.has(String(log.date || ""))) continue;
      matched.push(log);
      addLog(byDay, byExercise, log);
    }
    const labels = /* @__PURE__ */ new Map();
    for (const exercise of [...EXERCISES, ...normalizeExerciseList(data.exercises)]) {
      labels.set(exercise.id, tText(exercise.label || exercise.name || exercise.id));
    }
    let totalReps = 0;
    let totalSets = 0;
    const series = days.map((day) => {
      const bucket = byDay.get(day) || /* @__PURE__ */ new Map();
      let reps = 0;
      let sets = 0;
      for (const entry2 of bucket.values()) {
        reps += entry2.reps;
        sets += entry2.sets;
      }
      totalReps += reps;
      totalSets += sets;
      return { date: day, equivalent: reps, sets };
    });
    const exerciseRows = [];
    for (const exercise of [...EXERCISES, ...normalizeExerciseList(data.exercises)]) {
      const entry2 = byExercise.get(exercise.id);
      if (!entry2) continue;
      exerciseRows.push({
        exerciseId: exercise.id,
        label: labels.get(exercise.id) || exercise.id,
        equivalent: entry2.reps,
        sets: entry2.sets,
        times: entry2.times,
        unit: isTimed(exercise.id) ? "seconds" : "reps"
      });
    }
    const result = {
      scope,
      anchor: safeAnchor,
      from,
      to,
      dayCount: days.length,
      equivalent: totalReps,
      sets: totalSets,
      series,
      exerciseRows,
      logs: matched
    };
    if (scopeByExercise) result.byExercise = exerciseRows;
    return result;
  }
  function normalizeExerciseList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set(EXERCISES.map((exercise) => exercise.id));
    const out = [];
    for (const exercise of list) {
      if (!exercise || typeof exercise.id !== "string" || seen.has(exercise.id)) continue;
      seen.add(exercise.id);
      out.push(exercise);
    }
    return out;
  }

  // src/client/views/StatsView.ts
  var SCOPES = [
    { key: "day", label: "\u6309\u65E5" },
    { key: "week", label: "\u6309\u5468" },
    { key: "month", label: "\u6309\u6708" }
  ];
  var DIMENSIONS = [
    { key: "time", label: "\u6309\u65E5\u671F" },
    { key: "exercise", label: "\u6309\u8BAD\u7EC3\u9879\u76EE" }
  ];
  function filenameOf(scope, dimension, from, to) {
    const scopeName = dimension === "exercise" ? t("\u6309\u8BAD\u7EC3\u9879\u76EE") : t(scope === "day" ? "\u6309\u65E5" : scope === "week" ? "\u6309\u5468" : "\u6309\u6708");
    return `${t("\u5065\u8EAB\u6253\u5361")}-${scopeName}-${from}${to && to !== from ? "_" + to : ""}.md`;
  }
  function StatsView(props) {
    const { data, fetchJson: fetchJson3, downloadText: downloadText2 } = props;
    const [scope, setScope] = useStateSafe("day");
    const [dimension, setDimension] = useStateSafe("exercise");
    const [anchor, setAnchor] = useStateSafe(dateKey());
    const [message, setMessage] = useAutoNotice();
    const [busy, setBusy] = useStateSafe(false);
    const stats = buildStats(data, scope, anchor, dimension === "exercise");
    const exerciseRows = dimension === "exercise" ? [...stats.byExercise || stats.exerciseRows].sort((a, b) => b.equivalent - a.equivalent || b.sets - a.sets) : [];
    const seriesRows = stats.series.map((row) => ({
      label: row.date.slice(5),
      value: Number(row.equivalent) || 0,
      title: t("{date}\uFF1A{n} \u4E2A\u5F53\u91CF / {m} \u7EC4", { date: row.date, n: row.equivalent, m: row.sets })
    }));
    const exportMarkdown = async (writeToServer) => {
      if (!fetchJson3 || !downloadText2) {
        setMessage({ tone: "err", text: t("\u5BFC\u51FA\u63A5\u53E3\u672A\u5C31\u7EEA") });
        return;
      }
      setBusy(true);
      try {
        const query = `scope=${encodeURIComponent(scope)}&anchor=${encodeURIComponent(anchor)}&by=${dimension}${writeToServer ? "&write=1" : ""}`;
        const payload = await fetchJson3(`stats.export?${query}&format=json`);
        const markdown = payload.markdown || "";
        if (!markdown) throw new Error(t("\u5BFC\u51FA\u5185\u5BB9\u4E3A\u7A7A"));
        const filename = payload.filename || filenameOf(scope, dimension, stats.from, stats.to);
        downloadText2(filename, markdown);
        setMessage({
          tone: "ok",
          text: writeToServer ? t("\u5DF2\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230 {path}", { path: payload.path || t("\u6570\u636E\u76EE\u5F55/reports") }) : t("\u5DF2\u5BFC\u51FA {name}", { name: filename })
        });
      } catch (error) {
        setMessage({ tone: "err", text: error.message || String(error) });
      } finally {
        setBusy(false);
      }
    };
    return react_shim_default.createElement(
      "div",
      { className: "kf-list" },
      react_shim_default.createElement(Msg, { tone: message ? message.tone : "ok" }, message ? message.text : ""),
      // 2×2 网格：左列是两组切换标签，右列是基准日与导出按钮。同一行共享行高，左右自然水平对齐。
      react_shim_default.createElement(
        "div",
        {
          className: "kf-stats-top",
          // 关键布局也写成内联样式：即使 <head> 里的样式表还是旧的没刷新，两列也不会塌成一条竖排
          style: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", columnGap: "16px", rowGap: "14px" }
        },
        react_shim_default.createElement(
          "div",
          { className: "kf-tabs" },
          SCOPES.map(
            (option) => react_shim_default.createElement("button", { key: option.key, type: "button", className: "kf-tab", "data-active": String(scope === option.key), onClick: () => setScope(option.key) }, t(option.label))
          )
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-anchor kf-anchor-end" },
          react_shim_default.createElement("span", { className: "kf-muted" }, t("\u7EDF\u8BA1\u57FA\u51C6\u65E5")),
          react_shim_default.createElement("input", { className: "kf-input", type: "date", value: anchor, style: { width: "150px" }, onChange: (event) => setAnchor(event.target.value || dateKey()) }),
          react_shim_default.createElement(Btn, { onClick: () => setAnchor(dateKey()) }, t("\u56DE\u5230\u4ECA\u5929"))
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-tabs" },
          DIMENSIONS.map(
            (option) => react_shim_default.createElement("button", { key: option.key, type: "button", className: "kf-tab", "data-active": String(dimension === option.key), onClick: () => setDimension(option.key) }, t(option.label))
          )
        ),
        react_shim_default.createElement(
          "div",
          { className: "kf-anchor kf-anchor-end" },
          react_shim_default.createElement(Btn, { kind: "primary", disabled: busy, title: t("\u5BFC\u51FA Markdown \u62A5\u544A\uFF0C\u53EF\u4EE5\u76F4\u63A5\u8D34\u8FDB\u7B14\u8BB0\u6216\u804A\u5929"), onClick: () => void exportMarkdown(false) }, t("\u5BFC\u51FA Markdown")),
          react_shim_default.createElement(Btn, { disabled: busy, title: t("\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230\u6570\u636E\u76EE\u5F55\u7684 reports \u6587\u4EF6\u5939"), onClick: () => void exportMarkdown(true) }, t("\u5BFC\u51FA\u5E76\u4FDD\u5B58\u5230\u6570\u636E\u76EE\u5F55"))
        )
      ),
      react_shim_default.createElement(
        "div",
        { className: "kf-muted" },
        t("{from} ~ {to} \xB7 \u5171 {n} \u5929 \xB7 \u6253\u5361 {m} \u6B21", {
          from: stats.from,
          to: stats.to,
          n: stats.dayCount,
          m: (data.logs || []).filter((log) => log.date >= stats.from && log.date <= stats.to).length
        })
      ),
      react_shim_default.createElement(
        "div",
        { className: "kf-card kf-grid" },
        react_shim_default.createElement(Metric, { label: t("\u603B\u5F53\u91CF"), value: stats.equivalent }),
        react_shim_default.createElement(Metric, { label: t("\u603B\u7EC4\u6570"), value: stats.sets }),
        react_shim_default.createElement(Metric, { label: t("\u8BAD\u7EC3\u9879\u76EE"), value: stats.exerciseRows.length, unit: t("\u9879") })
      ),
      // 只有横向条形图一种：竖图在按月 30 天时既挤又点不到具体某天
      dimension === "time" ? react_shim_default.createElement("div", { className: "kf-card" }, react_shim_default.createElement(MiniBars, {
        label: t("\u6BCF\u65E5\u5F53\u91CF"),
        series: seriesRows.map((row) => ({ label: row.label, value: row.value, title: row.title }))
      })) : react_shim_default.createElement(
        "div",
        { className: "kf-card" },
        exerciseRows.length === 0 ? react_shim_default.createElement("div", { className: "kf-empty" }, t("\u8FD9\u6BB5\u65F6\u95F4\u6CA1\u6709\u8BAD\u7EC3\u8BB0\u5F55")) : react_shim_default.createElement(MiniBars, {
          label: t("\u6309\u8BAD\u7EC3\u9879\u76EE\u7684\u5F53\u91CF"),
          series: exerciseRows.map((row) => ({
            label: row.label,
            value: Math.round(row.equivalent),
            title: t("{name}\uFF1A{n} \u4E2A\u5F53\u91CF / {m} \u7EC4 / {k} \u6B21", { name: row.label, n: Math.round(row.equivalent), m: row.sets, k: row.times })
          }))
        })
      ),
      dimension === "exercise" ? react_shim_default.createElement(
        "table",
        { className: "kf-table" },
        react_shim_default.createElement(
          "thead",
          null,
          react_shim_default.createElement(
            "tr",
            null,
            react_shim_default.createElement("th", null, t("\u8BAD\u7EC3\u9879\u76EE")),
            react_shim_default.createElement("th", null, t("\u6B21\u6570")),
            react_shim_default.createElement("th", null, t("\u7EC4\u6570")),
            react_shim_default.createElement("th", null, t("\u5F53\u91CF"))
          )
        ),
        react_shim_default.createElement(
          "tbody",
          null,
          exerciseRows.map(
            (row) => react_shim_default.createElement(
              "tr",
              { key: row.exerciseId },
              react_shim_default.createElement("td", null, row.label),
              react_shim_default.createElement("td", null, String(row.times)),
              react_shim_default.createElement("td", null, String(row.sets)),
              react_shim_default.createElement("td", null, String(Math.round(row.equivalent)))
            )
          )
        )
      ) : null
    );
  }

  // src/client/PanelIcon.ts
  var DUMBBELL = "M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11";
  function PanelIcon(props) {
    const size = props.size || 16;
    return react_shim_default.createElement(
      "svg",
      {
        className: "kf-entry",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        focusable: "false",
        "aria-hidden": "true"
      },
      react_shim_default.createElement("path", { d: DUMBBELL })
    );
  }
  function DumbbellIcon(props) {
    const size = props.size || 18;
    return react_shim_default.createElement(
      "svg",
      {
        className: "kf-logo-svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        focusable: "false",
        "aria-hidden": "true"
      },
      react_shim_default.createElement("path", { d: DUMBBELL })
    );
  }

  // src/client/shell.ts
  var TABS = [
    { key: "today", label: "\u4ECA\u65E5\u8BA1\u5212" },
    { key: "templates", label: "\u8BA1\u5212\u6A21\u677F" },
    { key: "stats", label: "\u7EDF\u8BA1" },
    { key: "history", label: "\u5386\u53F2" }
  ];
  function PanelView(props) {
    const [tab, setTab] = useStateSafe("today");
    const store2 = useStore();
    const heading = props.title ? props.title() : t("\u5065\u8EAB\u6253\u5361");
    useEffectSafe(() => {
      if (!store2.loaded) void store2.refresh();
    }, []);
    const [errorNotice, setErrorNotice] = useAutoNotice();
    useEffectSafe(() => {
      if (store2.error) setErrorNotice(store2.error);
    }, [store2.error]);
    const switchLocale = () => {
      const next = otherLocale(locale());
      void store2.mutate("settings.save", { locale: next }, "");
    };
    const body = !store2.loaded ? react_shim_default.createElement("div", { className: "kf-empty" }, store2.error ? t("\u52A0\u8F7D\u5931\u8D25\uFF1A{msg}", { msg: store2.error }) : t("\u6B63\u5728\u52A0\u8F7D\u6570\u636E\u2026")) : tab === "templates" ? react_shim_default.createElement(TemplatesView, { data: store2.data, saveTemplate: store2.mutate }) : tab === "stats" ? react_shim_default.createElement(StatsView, { data: store2.data, onSaved: () => void store2.refresh(), fetchJson: store2.fetchJson, downloadText: props.downloadText }) : tab === "history" ? react_shim_default.createElement(HistoryView, { data: store2.data, onChanged: () => void store2.refresh(), fetchJson: store2.fetchJson, mutate: store2.mutate }) : react_shim_default.createElement(TodayView, { data: store2.data, onSaved: () => void 0, savePlan: store2.mutate });
    return react_shim_default.createElement(
      "div",
      { className: "kf-root" },
      react_shim_default.createElement(PluginHeader, {
        icon: react_shim_default.createElement(DumbbellIcon, { size: 18 }),
        title: heading,
        subtitle: `${dateKey()} \xB7 ${t("\u8BB0\u5F55\u4ECA\u5929\u7684\u8BAD\u7EC3\uFF0C\u6253\u5361\u540E\u8FDB\u5386\u53F2\u4E0E\u7EDF\u8BA1")}`,
        fetchJson: store2.fetchJson || props.fetchJson,
        localeLabel: LOCALE_LABELS[otherLocale(locale())],
        onToggleLocale: switchLocale
      }),
      errorNotice ? react_shim_default.createElement(Msg, { tone: "err" }, errorNotice) : null,
      react_shim_default.createElement(
        "div",
        { className: "kf-tabs" },
        TABS.map(
          (entry2) => react_shim_default.createElement(
            "button",
            { key: entry2.key, type: "button", className: "kf-tab", "data-active": String(tab === entry2.key), onClick: () => setTab(entry2.key) },
            t(entry2.label)
          )
        )
      ),
      body
    );
  }

  // src/client/index.ts
  var inject = ["slots", "locale", "layout"];
  function readPanelInfo(layout) {
    const active = Boolean(
      layout && typeof layout.panelInfo === "object" && layout.panelInfo && typeof layout.panelInfo.getSnapshot === "function" && layout.panelInfo.getSnapshot().activePanelId === PANEL_ID
    );
    return {
      // 布局层两种取法都认（isActive 是早期写法，active 是新写法）
      isActive: () => active,
      open: () => {
        if (layout && typeof layout.selectPanel === "function") layout.selectPanel(PANEL_ID);
      },
      active: () => active
    };
  }
  if (typeof window !== "undefined" && typeof document !== "undefined" && !window.__keepFitSelfTest) {
    const run = () => {
      const slots = {
        registry: [],
        inject(list, fn) {
          this.injected = list;
          return fn();
        },
        register(options, factory) {
          ;
          this.registry.push({ name: options && options.name, id: options && options.id, key: options && options.key, factory });
          return () => void 0;
        }
      };
      const ctx = {
        slots,
        effect: (fn) => fn(),
        get: () => void 0,
        locale: { register: () => () => void 0, get: () => "" }
      };
      const result = { ok: true };
      try {
        apply(ctx);
        result.registry = slots.registry.map((row) => row.name + "/" + (row.id || row.key));
        const icon = PanelIcon({ size: 18 });
        result.iconSize = icon && icon.props ? icon.props.width : null;
      } catch (error) {
        result.ok = false;
        result.error = String(error && error.stack ? error.stack : error);
      }
      ;
      window.__keepFitSelfTest = result;
    };
    const later = window.setTimeout || globalThis.setTimeout;
    if (typeof later === "function") later(run, 3e3);
    const w = window;
    const record = (label, value) => {
      w.__keepFitErrors = [...w.__keepFitErrors || [], { at: Date.now(), label, value: String(value) }].slice(-5);
    };
    if (typeof window.addEventListener === "function") {
      window.addEventListener("error", (event) => record("error", event.message || event));
      window.addEventListener("unhandledrejection", (event) => record("rejection", event.reason));
    }
  }
  function installReact(react) {
    return bindReact(react);
  }
  function apply(ctx) {
    if (typeof window !== "undefined") window.__keepFitCtx = ctx;
    const slots = ctx.slots;
    if (!slots || typeof slots.register !== "function") {
      console.error("[dsh-keep-fit] slots service missing, panel will not mount");
      return;
    }
    setLocale(platformLocale());
    ctx.effect(() => {
      useStyle();
      return () => void 0;
    }, "dsh-keep-fit: styles");
    const title = () => t("\u5065\u8EAB\u6253\u5361");
    const tryRegister = (list, register) => {
      try {
        ctx.effect(() => slots.inject(list, register), `dsh-keep-fit: ${list}`);
      } catch (error) {
        console.warn("[dsh-keep-fit] slot registration failed:", list, error);
      }
    };
    tryRegister(
      "sidebar.panellist",
      () => slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 55, label: () => title() }, PanelIcon)
    );
    tryRegister("main", () => {
      const layout = ctx.layout || (typeof ctx.get === "function" ? ctx.get("layout") : void 0);
      const info = readPanelInfo(layout);
      const Panel = (panelProps) => PanelView({ ...panelProps, title, fetchJson: fetchJson2, downloadText });
      slots.register({ name: "main", key: PANEL_ID, label: title(), panelInfo: info }, Panel);
    });
    try {
      if (ctx.locale && typeof ctx.locale.register === "function") {
        ctx.locale.register(NS, "zh-CN", { title: "\u5065\u8EAB\u6253\u5361" });
        ctx.locale.register(NS, "en", { title: "Keep Fit" });
      }
    } catch (error) {
      console.warn("[dsh-keep-fit] locale registration failed:", error);
    }
    if (typeof window !== "undefined") {
      ;
      window.__keepFitLastProbe = { injected: [...inject], panel: PANEL_ID };
    }
    console.info("[dsh-keep-fit] client module active");
    if (typeof window !== "undefined") {
      const w = window;
      const previous = Array.isArray(w.__keepFitInstances) ? w.__keepFitInstances : [];
      previous.push({ at: Date.now(), slots });
      w.__keepFitInstances = previous.slice(-5);
      w.__keepFitDiagnose = () => ({
        ...diagnose(slots),
        instances: (w.__keepFitInstances || []).map((row, index) => {
          const view = diagnose(row.slots);
          return { at: row.at, entries: view.entries, domRows: view.domRows };
        })
      });
    }
  }
  function diagnose(slots) {
    const out = { panelId: PANEL_ID, inject: [...inject] };
    try {
      const all = typeof slots.entries === "function" ? slots.entries("sidebar.panellist") : [];
      out.entries = all.map((entry2) => ({
        id: entry2?.options?.id,
        order: entry2?.options?.order,
        locale: entry2?.options?.locale,
        hasFactory: typeof entry2?.factory === "function" || typeof entry2?.Factory === "function"
      }));
    } catch (error) {
      out.entriesError = String(error);
    }
    try {
      out.injectedSlots = typeof slots.injected === "function" ? slots.injected() : void 0;
    } catch (error) {
      out.injectedError = String(error);
    }
    try {
      out.domRows = [...document.querySelectorAll('[class*="panelRow"], [class*="panelEntry"]')].map(
        (el) => (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)
      );
    } catch (error) {
      out.domError = String(error);
    }
    return out;
  }
  if (typeof window !== "undefined") {
    const w = window;
    w.__keepFitStore = store;
    w.__keepFitRefresh = () => store.refresh();
    w.__keepFitDebug = { mutate, fetchJson: fetchJson2, downloadText, PanelView, PanelIcon, PANEL_ID, AboutDialog, PluginHeader, HistoryView };
  }

  // src/client-entry.ts
  var MODULE_ID = "@langdex/dsh-keep-fit";
  var bridge = typeof window !== "undefined" ? window : globalThis;
  var previewReact = () => {
    try {
      return bridge.__keepFitReact || (typeof globalThis !== "undefined" ? globalThis.__keepFitReact : null);
    } catch (error) {
      return null;
    }
  };
  var plugin = {
    inject,
    apply: (ctx) => apply(ctx)
  };
  var loader = bridge.__ModuleLoader__;
  if (loader && typeof loader.load === "function") {
    const register = (id) => loader.load({ id, factory });
    const factory = (require2) => {
      let react = null;
      try {
        react = require2("react");
      } catch (error) {
        console.warn("[dsh-keep-fit] react not in module table, falling back to preview copy:", error && error.message);
      }
      if (!react || !react.createElement) react = previewReact();
      if (!react || !react.createElement) throw new Error("[dsh-keep-fit] cannot resolve react from the client module table");
      const shared = react.default || react;
      installReact(shared);
      return plugin;
    };
    register(MODULE_ID);
    if (PANEL_ID !== MODULE_ID) register(PANEL_ID);
  } else {
    bridge.__keepFitPlugin = plugin;
  }
})();
