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
function formatDateTime(value, minutes = OFFSET_MINUTES) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return typeof value === "string" ? value : "";
  return isoWithOffset(ms, minutes).replace("T", " ").slice(0, 16);
}

// src/host/index.ts
import * as path from "node:path";
import { readFileSync } from "node:fs";

// src/host/http.ts
import { promises as fsp } from "node:fs";
var MAX_BODY_BYTES = 4 * 1024 * 1024;
var HttpError = class extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
};
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", (error) => reject(error));
  });
}
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(body);
}
function originHost(value) {
  const text2 = String(value || "").trim();
  if (!text2) return "";
  if (text2.startsWith("[")) {
    const end = text2.indexOf("]");
    return end >= 0 ? text2.slice(0, end + 1) : text2;
  }
  const colon = text2.lastIndexOf(":");
  return colon > 0 && text2.indexOf(":") === colon ? text2.slice(0, colon) : text2;
}
function isLoopback(host) {
  const found = originHost(host).toLowerCase();
  return found === "127.0.0.1" || found === "localhost" || found === "[::1]" || found === "::1";
}
function isTrustedLocalRequest(req) {
  const headers = req.headers || {};
  const host = String(headers.host || "");
  if (!isLoopback(host)) return { ok: false, reason: `host ${host || "(empty)"} is not loopback` };
  const site = String(headers["sec-fetch-site"] || "").toLowerCase();
  if (site === "cross-site") return { ok: false, reason: "sec-fetch-site: cross-site" };
  const origin = String(headers.origin || "");
  if (origin && origin !== "null") {
    let originHostname = "";
    try {
      originHostname = new URL(origin).host;
    } catch {
      return { ok: false, reason: `bad origin ${origin}` };
    }
    if (originHostname !== host) return { ok: false, reason: `origin ${originHostname} != host ${host}` };
  }
  return { ok: true, reason: "" };
}
function isBrowserRequest(headers) {
  return Boolean(headers.origin || headers["sec-fetch-site"] || headers["sec-fetch-mode"] || headers["sec-fetch-dest"]);
}
function connectionRejection(connection, headers) {
  if (!isBrowserRequest(headers)) return void 0;
  if (!connection || typeof connection.requestRejection !== "function") return void 0;
  try {
    return connection.requestRejection({ headers }) ?? void 0;
  } catch {
    return 401;
  }
}
function createIconReader(resourcesDir) {
  let cache = null;
  return {
    async read() {
      if (cache) return cache;
      try {
        cache = await fsp.readFile(`${resourcesDir}/icon.svg`);
        return cache;
      } catch {
        return null;
      }
    }
  };
}
function parseJsonBody(text2) {
  const raw = String(text2 || "").trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    throw new HttpError(400, "request body is not valid JSON");
  }
}

// src/host/routes.ts
import { promises as fsp3 } from "node:fs";
import { join as join3 } from "node:path";

// src/shared/i18n.ts
var DEFAULT_LOCALE = "zh-CN";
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
function scopeLabel(locale, scope, byExercise) {
  if (byExercise) return tr(locale, "\u6309\u8BAD\u7EC3\u9879\u76EE");
  if (scope === "week") return tr(locale, "\u6309\u5468");
  if (scope === "month") return tr(locale, "\u6309\u6708");
  return tr(locale, "\u6309\u65E5");
}
function isLocale(raw) {
  return raw === "zh-CN" || raw === "en";
}
function normalizePreference(raw) {
  return isLocale(raw) ? raw : "";
}
function tr(locale, text2, params) {
  const template = locale === "en" ? EN[text2] || text2 : text2;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => key in params ? String(params[key]) : match);
}

// src/shared/exercises.ts
function entry(id, unit) {
  const name2 = EXERCISE_NAMES[id] || id;
  return { id, name: name2, label: name2, unit, timed: unit === "seconds" };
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

// src/shared/date.ts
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

// src/host/markdown.ts
function perSet(item, exercises, num2) {
  const ex = exercises.find((entry2) => entry2.id === item.exerciseId);
  return ex && ex.timed ? num2(item.duration, 0, 36e3) / 10 : num2(item.reps, 0, 1e4);
}
function mdCell(value) {
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, " ");
}
function tOf(opts) {
  const chosen = isLocale(opts.locale) ? opts.locale : DEFAULT_LOCALE;
  return (text2, params) => tr(chosen, text2, params);
}
function itemLabel(item, opts) {
  const t = tOf(opts);
  const ex = opts.exercises.find((entry2) => entry2.id === item.exerciseId);
  const sets = opts.num(item.sets, 1, 100);
  const name2 = ex ? t(ex.name) : String(item.exerciseId);
  if (ex && ex.timed) return t("{name} {duration} \u79D2 \xD7 {sets} \u7EC4", { name: name2, duration: opts.num(item.duration, 0, 36e3), sets });
  return t("{name} {reps} \u4E2A \xD7 {sets} \u7EC4", { name: name2, reps: opts.num(item.reps, 0, 1e4), sets });
}
function buildExportStats(data, scope, anchor, opts) {
  const t = tOf(opts);
  const plans = data.plans || [];
  const logs = data.logs || [];
  const plansById = new Map(plans.map((plan) => [plan.id, plan]));
  const from = scope === "week" ? opts.weekStart(anchor) : scope === "month" ? `${anchor.slice(0, 7)}-01` : anchor;
  const to = scope === "week" ? opts.shiftKey(from, 6) : scope === "month" ? opts.shiftKey(`${opts.shiftKey(from, 32).slice(0, 7)}-01`, -1) : anchor;
  const reached = logs.filter((log) => log.date >= from && log.date <= to);
  const byDate = /* @__PURE__ */ new Map();
  const byExercise = /* @__PURE__ */ new Map();
  let totalReps = 0;
  let totalSets = 0;
  for (const log of reached) {
    const plan = plansById.get(log.planId);
    const items = Array.isArray(log.items) && log.items.length ? log.items : plan ? plan.items || [] : [];
    const bucket = byDate.get(log.date) ?? { date: log.date, reps: 0, sets: 0 };
    for (const item of items) {
      const sets = opts.num(item.sets, 0, 100);
      const reps = perSet(item, opts.exercises, opts.num) * (sets || 1);
      bucket.reps += reps;
      bucket.sets += sets;
      totalReps += reps;
      totalSets += sets;
      const row = byExercise.get(item.exerciseId) ?? { exerciseId: item.exerciseId, times: 0, sets: 0, equivalent: 0 };
      row.times += 1;
      row.sets += sets;
      row.equivalent += reps;
      byExercise.set(item.exerciseId, row);
    }
    byDate.set(log.date, bucket);
  }
  const series = [];
  for (let cursor = from; cursor <= to; cursor = opts.shiftKey(cursor, 1)) {
    const bucket = byDate.get(cursor);
    series.push({ date: cursor, equivalent: Math.round(bucket ? bucket.reps : 0), sets: bucket ? bucket.sets : 0 });
  }
  return {
    scope,
    anchor,
    from,
    to,
    dayCount: reached.length,
    equivalent: Math.round(totalReps),
    sets: totalSets,
    series: scope === "day" ? series.slice(-7) : series,
    exerciseRows: [...byExercise.values()].sort((a, b) => b.equivalent - a.equivalent),
    logs: reached.map((log) => {
      const plan = plansById.get(log.planId);
      return { ...log, planName: (plan ? plan.name : log.planName) || t("\u8BAD\u7EC3") };
    })
  };
}
function renderMarkdown(result, opts) {
  const t = tOf(opts);
  const scopeLabel2 = result.scope === "day" ? t("\u6309\u65E5") : result.scope === "week" ? t("\u6309\u5468") : t("\u6309\u6708");
  const byExercise = result.byExercise === true;
  const lines = [];
  lines.push(t("# \u5065\u8EAB\u6253\u5361\u7EDF\u8BA1\uFF08{scope}\uFF09", { scope: byExercise ? t("\u6309\u8BAD\u7EC3\u9879\u76EE") : scopeLabel2 }), "");
  lines.push(t("> \u751F\u6210\u65F6\u95F4\uFF1A{time}\uFF08UTC+8\uFF09", { time: formatDateTime(Date.now()) }), "");
  lines.push(t("- \u533A\u95F4\uFF1A{from} ~ {to}", { from: result.from, to: result.to }));
  lines.push(t("- \u6253\u5361\u5929\u6570\uFF1A{n}", { n: result.dayCount }));
  lines.push(t("- \u8BAD\u7EC3\u5F53\u91CF\u5408\u8BA1\uFF1A{n}", { n: result.equivalent }));
  lines.push(t("- \u603B\u7EC4\u6570\uFF1A{n}", { n: result.sets }), "");
  const exerciseTable = () => {
    if (!result.exerciseRows.length) {
      lines.push(t("_\u8FD9\u4E2A\u533A\u95F4\u8FD8\u6CA1\u6709\u6253\u5361\u8BB0\u5F55\u3002_"));
      return;
    }
    lines.push(t("| \u8BAD\u7EC3\u9879\u76EE | \u6B21\u6570 | \u7EC4\u6570 | \u8BAD\u7EC3\u5F53\u91CF |"), t("| --- | --- | --- | --- |"));
    for (const row of result.exerciseRows) {
      const ex = opts.exercises.find((entry2) => entry2.id === row.exerciseId);
      lines.push(`| ${mdCell(ex ? t(ex.name) : row.exerciseId)} | ${row.times} | ${row.sets} | ${Math.round(row.equivalent)} |`);
    }
  };
  if (byExercise) {
    lines.push(t("## \u6309\u8BAD\u7EC3\u9879\u76EE"), "");
    exerciseTable();
    lines.push("");
  }
  lines.push(t("## \u6309\u65E5\u660E\u7EC6"), "");
  lines.push(t("| \u65E5\u671F | \u8BAD\u7EC3\u5F53\u91CF | \u7EC4\u6570 | \u611F\u53D7 |"), t("| --- | --- | --- | --- |"));
  for (const item of result.series) {
    const log = result.logs.find((entry2) => entry2.date === String(item.date));
    const feelings = log && Array.isArray(log.items) ? [...new Set(log.items.map((it) => it.feeling ? t(it.feeling) : "").filter(Boolean))].join(t("\u3001")) : "";
    lines.push(`| ${item.date} | ${item.equivalent} | ${item.sets} | ${mdCell(feelings) || "-"} |`);
  }
  if (!byExercise) {
    lines.push("", t("## \u6309\u8BAD\u7EC3\u9879\u76EE"), "");
    exerciseTable();
  }
  lines.push("", t("## \u6253\u5361\u8BB0\u5F55"), "");
  if (!result.logs.length) lines.push(t("_\u8FD9\u4E2A\u533A\u95F4\u8FD8\u6CA1\u6709\u6253\u5361\u8BB0\u5F55\u3002_"));
  else {
    for (const log of result.logs) {
      lines.push(`### ${log.date} \xB7 ${mdCell(log.planName)}`, "");
      const items = Array.isArray(log.items) ? log.items : [];
      for (const item of items) {
        const rest = opts.num(item.restSeconds, 0, 3600) || opts.restDefault;
        lines.push(t("- {item} \xB7 \u4F11\u606F {rest} \u79D2{feeling}", { item: itemLabel(item, opts), rest, feeling: item.feeling ? " \xB7 " + mdCell(t(item.feeling)) : "" }));
      }
      lines.push("");
    }
  }
  lines.push("", "---", "", t("\u7531 dsh-keep-fit \u63D2\u4EF6\u751F\u6210\u3002"));
  return lines.join("\n");
}

// src/host/reveal.ts
import { execFile, spawn } from "node:child_process";
import { basename, dirname as dirname2, join as join2 } from "node:path";
import { fileURLToPath } from "node:url";

// src/host/storage.ts
import { promises as fsp2 } from "node:fs";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
var DATA_FILE = "dsh-keep-fit.json";
var DATA_DIR_NAME = "dsh-keep-fit";
var LEGACY_DATA_FILE = "keep-fit.json";
var LEGACY_DATA_DIR_NAME = "keep-fit";
function resolveDataDir(env = process.env) {
  const base = (env.DSH_HOME || "").trim();
  if (base) return join(base, DATA_DIR_NAME);
  return join(homedir(), ".dsh", DATA_DIR_NAME);
}
async function migrateLegacyData(dataDir, dataFile) {
  try {
    if (existsSync(dataFile)) return "";
    const legacyDir = join(dirname(dataDir), LEGACY_DATA_DIR_NAME);
    const legacyFile = join(legacyDir, LEGACY_DATA_FILE);
    if (!existsSync(legacyFile)) return "";
    await fsp2.mkdir(dataDir, { recursive: true });
    await fsp2.copyFile(legacyFile, dataFile);
    return legacyFile;
  } catch {
    return "";
  }
}
function windowsPath(value) {
  return String(value).split("/").join("\\");
}
async function readJsonFile(file) {
  let raw;
  try {
    raw = await fsp2.readFile(file, "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") return { data: emptyData(), recoveredFrom: "" };
    throw error;
  }
  try {
    return { data: JSON.parse(raw), recoveredFrom: "" };
  } catch {
    const backup = `${file}.broken-${Date.now()}`;
    try {
      await fsp2.copyFile(file, backup);
    } catch {
    }
    return { data: emptyData(), recoveredFrom: backup };
  }
}
async function writeJsonFile(file, data) {
  const dir = file.slice(0, Math.max(file.lastIndexOf("/"), file.lastIndexOf("\\")));
  await fsp2.mkdir(dir, { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fsp2.writeFile(tmp, `${JSON.stringify(data, null, 2)}
`, "utf8");
  await fsp2.rename(tmp, file);
}
function createCapabilities(options = {}) {
  const dataDir = options.dataDir || resolveDataDir();
  const dataFile = options.dataFile || windowsPath(join(dataDir, DATA_FILE));
  let tail = Promise.resolve();
  let migrationTried = false;
  const withData = (mutate) => {
    const run = async () => {
      if (!migrationTried) {
        migrationTried = true;
        const movedFrom = await migrateLegacyData(dataDir, dataFile);
        if (movedFrom) {
          try {
            console.info(`[dsh-keep-fit] \u5DF2\u628A\u65E7\u6570\u636E\u8FC1\u79FB\u5230\u65B0\u76EE\u5F55\uFF1A${movedFrom} \u2192 ${dataFile}`);
          } catch {
          }
        }
      }
      const { data, recoveredFrom } = await readJsonFile(dataFile);
      if (recoveredFrom) data.recoveredFrom = recoveredFrom;
      const result = mutate ? await mutate(data) : data;
      if (mutate && result !== void 0 && result !== null) {
        const payload = result;
        if (payload && typeof payload === "object" && "recoveredFrom" in payload) {
          delete payload.recoveredFrom;
        }
        await writeJsonFile(dataFile, payload);
      }
      return result;
    };
    const next = tail.then(run, run);
    tail = next.then(
      () => void 0,
      () => void 0
    );
    return next;
  };
  return { withData, dataFile };
}
function resourcesDirOf(here) {
  return join(here, "..", "resources");
}

// src/host/reveal.ts
var REVEAL_PS1_NAME = "raise-ps.ps1";
function moduleDir(moduleUrl) {
  return dirname2(fileURLToPath(moduleUrl));
}
function runPowerShellScript(script, args) {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", windowsPath(script), ...args],
      { timeout: 15e3, windowsHide: true, encoding: "utf8" },
      (error, stdout, stderr) => {
        const detail = error ? Buffer.from(stderr || "", "latin1").toString("utf8").trim() || error.message : "";
        resolve({ launched: !error, error: detail });
      }
    );
  });
}
function spawnDetached(command, args) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, { detached: true, stdio: "ignore", windowsHide: true });
    } catch {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => resolve(true), 1200);
    child.once("error", () => {
      clearTimeout(timer);
      resolve(false);
    });
    child.once("spawn", () => {
      clearTimeout(timer);
      resolve(true);
    });
    child.unref();
  });
}
async function launchReveal(dir, focusFile, revealScript) {
  if (process.platform === "win32") {
    const args = ["-Target", windowsPath(dir)];
    if (focusFile) args.push("-Focus", windowsPath(focusFile));
    return runPowerShellScript(revealScript, args);
  }
  const [command, commandArgs] = process.platform === "darwin" ? ["open", ["-R", focusFile || dir]] : ["xdg-open", [dir]];
  return { launched: await spawnDetached(command, commandArgs), error: "" };
}

// src/host/update.ts
var FALLBACK = {
  name: "@langdex/dsh-keep-fit",
  version: "0.0.0",
  description: "\u5065\u8EAB\u6253\u5361\uFF1A\u6BCF\u65E5\u8BAD\u7EC3\u8BA1\u5212\u3001\u6A21\u677F\u590D\u7528\u3001\u65E5/\u5468/\u6708\u4E0E\u8BAD\u7EC3\u9879\u76EE\u7EDF\u8BA1\uFF0C\u652F\u6301\u5BFC\u51FA Markdown\u3002",
  license: "MIT",
  repository: "Langdex/dsh-keep-fit"
};
function repositoryOf(raw) {
  const value = typeof raw === "string" ? raw : raw && typeof raw === "object" && typeof raw.url === "string" ? raw.url : "";
  if (!value) return FALLBACK.repository;
  return String(value).replace(/^git\+/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/^git@github\.com:/i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
}
function readPluginMeta(text2) {
  try {
    const pkg = JSON.parse(text2);
    return {
      name: typeof pkg.name === "string" && pkg.name ? pkg.name : FALLBACK.name,
      version: typeof pkg.version === "string" && pkg.version ? pkg.version : FALLBACK.version,
      description: typeof pkg.description === "string" && pkg.description ? pkg.description : FALLBACK.description,
      license: typeof pkg.license === "string" && pkg.license ? pkg.license : FALLBACK.license,
      repository: repositoryOf(pkg.repository)
    };
  } catch {
    return { ...FALLBACK };
  }
}
function fallbackMeta() {
  return { ...FALLBACK };
}
function compareVersion(a, b) {
  const parse = (value) => String(value).replace(/^v/i, "").split(".").map((part) => {
    const n = Number.parseInt(part.replace(/[^0-9].*$/, ""), 10);
    return Number.isFinite(n) ? n : 0;
  });
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}
function pickLatest(tags) {
  let best = "";
  for (const tag of tags) {
    const clean = String(tag || "").replace(/^v/i, "").trim();
    if (!/^\d+(\.\d+)*$/.test(clean)) continue;
    if (!best || compareVersion(clean, best) > 0) best = clean;
  }
  return best;
}
async function checkUpdate(repo, current, locale = DEFAULT_LOCALE, timeoutMs = 8e3) {
  const t = (text2, params) => tr(isLocale(locale) ? locale : DEFAULT_LOCALE, text2, params);
  const url = `https://github.com/${repo}/releases`;
  const base = { ok: false, current, latest: "", hasUpdate: false, url, checkedAt: nowIso() };
  if (!repo) return { ...base, error: t("\u6CA1\u6709\u914D\u7F6E\u4ED3\u5E93\u5730\u5740") };
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/tags?per_page=30`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "dsh-keep-fit-update-check" },
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (response.status === 404) return { ...base, error: t("\u4ED3\u5E93\u4E0D\u5B58\u5728\u6216\u8FD8\u662F\u79C1\u6709\u7684") };
    if (response.status === 403) return { ...base, error: t("GitHub \u63A5\u53E3\u9650\u6D41\u4E86\uFF0C\u8FC7\u4E00\u4F1A\u513F\u518D\u8BD5") };
    if (!response.ok) return { ...base, error: t("GitHub \u8FD4\u56DE HTTP {status}", { status: response.status }) };
    const list = await response.json();
    if (!Array.isArray(list) || list.length === 0) return { ...base, ok: true, latest: "" };
    const latest = pickLatest(list.map((item) => String(item?.name || "")));
    if (!latest) return { ...base, ok: true, latest: "" };
    return { ...base, ok: true, latest, hasUpdate: compareVersion(latest, current) > 0 };
  } catch (error) {
    const message = error && error.name === "TimeoutError" ? t("\u8FDE GitHub \u8D85\u65F6\u4E86") : String(error && error.message || error);
    return { ...base, error: message };
  }
}

// src/host/routes.ts
var MAX_LOGS = 2e4;
var REPORTS_DIR = "reports";
function upsert(list, entity, limit, front = false) {
  const index = list.findIndex((item) => item.id === entity.id);
  if (index >= 0) list[index] = entity;
  else if (front) list.unshift(entity);
  else list.push(entity);
  if (list.length > limit) list.splice(0, list.length - limit);
}
function createRoutes(deps) {
  const { store, dataDir, dataFile, revealScript, meta } = deps;
  const withData = store.withData;
  const markdownOptions = (locale) => ({
    exercises: EXERCISES,
    restDefault: 120,
    locale,
    num: (value, min, max) => num(value, min, max),
    weekStart: (key) => weekStart(key),
    shiftKey: (key, delta) => shiftKey(key, delta)
  });
  return {
    /** 一次拿全量：前端首屏用。 */
    async state() {
      const data = await withData();
      return { ok: true, data, exercises: EXERCISES, updatedAt: nowIso() };
    },
    async "template.save"(body) {
      const raw = body.template && typeof body.template === "object" ? body.template : body;
      const template = normalizeTemplate(raw);
      await withData((data) => {
        upsert(data.templates, template, 200, true);
        return data;
      });
      return { ok: true, template };
    },
    async "template.delete"(body) {
      const id = text(body.id, 80) || text(body.templateId, 80);
      if (!id) return { ok: false, error: "missing-id" };
      await withData((data) => {
        data.templates = data.templates.filter((item) => item.id !== id);
        return data;
      });
      return { ok: true, id };
    },
    /**
     * 界面语言偏好：存在插件自己的数据文件里（`settings.locale`）。
     * '' = 跟随平台语言；前端保存后 mutate 会立刻 refresh，所以切换是即时生效的。
     */
    async "settings.save"(body) {
      const locale = normalizePreference(body && body.locale);
      await withData((data) => {
        data.settings = { locale };
        return data;
      });
      return { ok: true, settings: { locale } };
    },
    async "plan.save"(body) {
      const raw = body.plan && typeof body.plan === "object" ? body.plan : body;
      const plan = normalizePlan(raw);
      await withData((data) => {
        upsert(data.plans, plan, 3e3);
        return data;
      });
      return { ok: true, plan };
    },
    /**
     * 删除计划。打卡记录用 planId 索到计划上，计划没了记录就是孤儿，
     * 所以跟 plan.cancel 一样连记录一起删——否则历史里会留下点不开、也撤销不掉的幽灵条目，
     * 统计里的次数/当量还会把它算进去。
     */
    async "plan.delete"(body) {
      const id = text(body.id, 80) || text(body.planId, 80);
      if (!id) return { ok: false, error: "missing-id" };
      let removedLogs = 0;
      await withData((data) => {
        data.plans = data.plans.filter((item) => item.id !== id);
        const before = data.logs.length;
        data.logs = data.logs.filter((item) => item.planId !== id);
        removedLogs = before - data.logs.length;
        return data;
      });
      return { ok: true, id, removedLogs };
    },
    async "plan.checkin"(body) {
      const planId = text(body.id, 80) || text(body.planId, 80);
      if (!planId) return { ok: false, error: "missing-id" };
      const feasibility = await withData();
      const savedLocale = feasibility.settings && feasibility.settings.locale;
      const locale = isLocale(savedLocale) ? savedLocale : DEFAULT_LOCALE;
      const planMissing = tr(locale, "\u8BA1\u5212\u4E0D\u5B58\u5728");
      const found = feasibility.plans.find((item) => item.id === planId);
      if (!found) throw Object.assign(new Error(planMissing), { status: 404, code: "plan-not-found" });
      let record;
      const plan = await withData((data) => {
        const target = data.plans.find((item) => item.id === planId);
        if (!target) throw Object.assign(new Error(planMissing), { status: 404, code: "plan-not-found" });
        const now = nowIso();
        target.done = true;
        target.doneAt = now;
        target.updatedAt = now;
        const log = normalizeLog({
          ...target,
          id: normalizeLog({ ...target, id: `log_${target.id}` }).id,
          planId: target.id,
          planName: target.name,
          checkinAt: now
        });
        const index = data.logs.findIndex((item) => item.planId === target.id && item.date === target.date);
        if (index >= 0) data.logs[index] = log;
        else data.logs.push(log);
        if (data.logs.length > MAX_LOGS) data.logs = data.logs.slice(-MAX_LOGS);
        record = log;
        return data;
      });
      return { ok: true, log: record, plan, id: planId };
    },
    async "plan.cancel"(body) {
      const planId = text(body.id, 80) || text(body.planId, 80);
      if (!planId) return { ok: false, error: "missing-id" };
      await withData((data) => {
        const target = data.plans.find((plan) => plan.id === planId);
        if (target) {
          target.done = false;
          target.doneAt = "";
          target.updatedAt = nowIso();
        }
        data.logs = data.logs.filter((log) => log.planId !== planId);
        return data;
      });
      return { ok: true, id: planId };
    },
    /**
     * 清空历史：只删训练记录，**模板和计划不动**（模板是配置，计划是当天安排）。
     * 必须 return data —— 这里曾把统计对象当返回值写进文件，整份数据被覆盖过。
     */
    async "history.clear"() {
      let removed = 0;
      const data = await withData((current) => {
        removed = current.logs.length;
        current.logs = [];
        return current;
      });
      return { ok: true, removed: { logs: removed }, ...data };
    },
    async "data.reveal"(body, query) {
      const targetDir = windowsPath(dataDir);
      const selectFile = (query?.select ?? "1") !== "0";
      const file = windowsPath(dataFile);
      const exists = await fsp3.access(file).then(() => true).catch(() => false);
      const reveal = await launchReveal(targetDir, selectFile && exists ? file : "", revealScript);
      return { ok: true, launched: reveal.launched, error: reveal.error, path: targetDir, file: exists ? file : "" };
    },
    /**
     * 统计导出：
     * - format=json（默认）回结构化数据，前端拿去直接下载；
     * - ?format=md 由路由层按 Markdown 文本返回；
     * - ?write=1 时额外把 Markdown 写到 $DSH_HOME/dsh-keep-fit/reports/ 并返回绝对路径。
     */
    async "stats.export"(body, query) {
      const q = query || {};
      const scope = ["day", "week", "month"].includes(q.scope) ? q.scope : "week";
      const byExercise = q.by === "exercise" || q.by === "item";
      const anchor = q.anchor && /^\d{4}-\d{2}-\d{2}$/.test(q.anchor) ? q.anchor : nowDateKey();
      const data = await withData();
      const normalized = normalizeData(data);
      const saved = normalized.settings && normalized.settings.locale;
      const reportLocale = isLocale(saved) ? saved : DEFAULT_LOCALE;
      const options = markdownOptions(reportLocale);
      const result = { ...buildExportStats(normalized, scope, anchor, options), byExercise };
      const markdown = renderMarkdown(result, options);
      const label = scopeLabel(reportLocale, scope, byExercise);
      const filename = tr(reportLocale, "\u5065\u8EAB\u6253\u5361") + "-" + label + "-" + result.from + (result.from === result.to ? "" : "_" + result.to) + ".md";
      let written = "";
      if (q.write === "1" || body?.write === 1) {
        const dir = join3(dataDir, REPORTS_DIR);
        await fsp3.mkdir(dir, { recursive: true });
        written = windowsPath(join3(dir, filename));
        await fsp3.writeFile(written, markdown, "utf8");
      }
      return { ok: true, filename, markdown, written, stats: result };
    },
    /** 供 e2e 用：把模板/计划/记录全归一一次，顺手回写（幂等）。 */
    async "data.normalize"() {
      const data = await withData((current) => normalizeData(current));
      return { ok: true, logs: data.logs.length, plans: data.plans.length, templates: data.templates.length };
    },
    /**
     * 插件自我介绍：包名、版本、仓库、许可。
     * 界面顶部那行与「关于」弹窗都读它，避免前端再抄一份版本号。
     */
    async "plugin.info"() {
      return { ok: true, meta };
    },
    /**
     * 检查更新：拿仓库的 tag 和当前版本比。
     * 没网/被限流/仓库还没打 tag 都正常返回，由前端决定怎么提示。
     */
    async "update.check"() {
      const normalized = normalizeData(await withData());
      const saved = normalized.settings && normalized.settings.locale;
      return checkUpdate(meta.repository, meta.version, isLocale(saved) ? saved : DEFAULT_LOCALE);
    }
  };
}

// src/host/index.ts
var name = "dsh-keep-fit";
var inject = ["webServer"];
var ROUTE_SEGMENT = "/dsh-keep-fit-api";
function apply(ctx) {
  const dataDir = resolveDataDir();
  const dataFile = windowsPath(path.join(dataDir, DATA_FILE));
  const here = moduleDir(import.meta.url);
  const revealScript = path.join(here, REVEAL_PS1_NAME);
  const resourcesDir = resourcesDirOf(here);
  const getIcon = createIconReader(resourcesDir);
  const store = createCapabilities({ dataFile });
  let meta = fallbackMeta();
  try {
    meta = readPluginMeta(readFileSync(path.join(here, "package.json"), "utf8"));
  } catch {
  }
  const routes = createRoutes({ store, dataDir, dataFile, revealScript, meta });
  async function handle(rest, method, body, query) {
    if (rest === "icon.svg" && method === "GET") {
      const svg = await getIcon.read();
      return {
        kind: "raw",
        status: 200,
        headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "max-age=3600" },
        body: svg ?? Buffer.alloc(0)
      };
    }
    const handler = routes[rest];
    if (typeof handler !== "function") {
      return { kind: "json", status: 404, payload: { ok: false, error: "not-found", detail: rest } };
    }
    const payload = method === "GET" || method === "HEAD" ? {} : parseJsonBody(body);
    const value = await handler(payload, query);
    if (query?.format === "md" && typeof value?.markdown === "string") {
      return {
        kind: "raw",
        status: 200,
        headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store" },
        body: Buffer.from(value.markdown, "utf8")
      };
    }
    return { kind: "json", status: 200, payload: value };
  }
  ctx.effect(
    () => ctx.webServer.register({
      kind: "prefix",
      path: ROUTE_SEGMENT,
      handler: async (req, res) => {
        try {
          const trust = isTrustedLocalRequest(req);
          if (!trust.ok) {
            sendJson(res, 401, { ok: false, error: "forbidden-origin", detail: trust.reason });
            return;
          }
          const connection = typeof ctx.get === "function" ? ctx.get("connection") : void 0;
          const rejected = connectionRejection(connection, req.headers ?? {});
          if (rejected) {
            sendJson(res, rejected, { ok: false, error: "forbidden-connection" });
            return;
          }
          const url = new URL(req.url ?? "/", "http://localhost");
          const rest = decodeURIComponent(url.pathname.slice(ROUTE_SEGMENT.length + 1));
          const method = req.method ?? "GET";
          const readsBody = method === "POST" || method === "PUT" || method === "PATCH";
          const body = readsBody ? await readBody(req) : "";
          const reply = await handle(rest, method, body, Object.fromEntries(url.searchParams));
          if (reply.kind === "raw") {
            res.writeHead(reply.status, { ...reply.headers, "content-length": reply.body.byteLength });
            res.end(reply.body);
            return;
          }
          sendJson(res, reply.status, reply.payload);
        } catch (error) {
          const status = typeof error?.status === "number" ? error.status : 500;
          if (status === 500) ctx.logger?.warn?.(`[dsh-keep-fit] route failed: ${error instanceof Error ? error.message : String(error)}`);
          if (!res.writableEnded) {
            sendJson(res, status, {
              ok: false,
              error: status === 500 ? "internal-error" : "bad-request",
              detail: error instanceof Error ? error.message : String(error)
            });
          }
        }
      }
    }),
    `dsh-keep-fit: ${ROUTE_SEGMENT} api route`
  );
  ctx.logger?.info?.(`[dsh-keep-fit] \u6570\u636E\u6587\u4EF6\uFF1A${dataFile} \xB7 \u52A0\u8F7D\u4E8E ${nowIso()}`);
}
export {
  apply,
  inject,
  name
};
