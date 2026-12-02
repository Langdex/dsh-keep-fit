/**
 * 从 DSH 安装目录的 app.asar 里按路径取文件（不解包、不装 asar 工具）。
 *
 * 用法：
 *   node tools/asar.mjs list <路径片段>
 *   node tools/asar.mjs cat <asar 内路径>
 *
 * 头部规则（已在本机核对）：偏移 4/12 各有一个 u32 长度，取较小者才是真实头部大小；
 * 头部 JSON 从偏移 16 开始；数据区起点 = 16 + 头部大小；条目 offset 在 JSON 里是字符串。
 *
 * 坑：这台机器的 asar 里，部分条目的 offset 指到了上一个文件的收尾字节上
 * （表现为文件头多出 2~3 字节残片、文件尾少同样多字节，JSON 解析失败 / JS “Unexpected end of input”）。
 * 所以这里按 0..8 字节的偏移做候选，用「JSON 能解析」或「JS 括号配平」判断哪个位移是真的。
 */
import fs from 'node:fs'

const ASAR = process.env.DSH_ASAR || 'D:/Program Files/DeepSeek/resources/app.asar'
const MAX_SHIFT = 8

let cache = null
function open () {
  if (cache) return cache
  const fd = fs.openSync(ASAR, 'r')
  const head = Buffer.alloc(16)
  fs.readSync(fd, head, 0, 16, 0)
  const size = Math.min(head.readUInt32LE(4), head.readUInt32LE(12))
  const buf = Buffer.alloc(size)
  fs.readSync(fd, buf, 0, size, 16)
  cache = { fd, base: 16 + size, header: JSON.parse(buf.toString('utf8')) }
  return cache
}

function nodeAt (rel) {
  const { header } = open()
  let node = header
  for (const part of rel.split('/').filter(Boolean)) {
    if (!node || !node.files || !node.files[part]) return null
    node = node.files[part]
  }
  return node
}

export function walk (node = open().header, prefix = '', out = []) {
  for (const [name, child] of Object.entries(node.files || {})) {
    const full = prefix ? `${prefix}/${name}` : name
    if (child.files) walk(child, full, out)
    else out.push({ path: full, size: Number(child.size), offset: Number(child.offset) })
  }
  return out
}

/** 粗粒度括号配平：跳过字符串与注释，用来判断“代码是否被截断”。 */
export function looksComplete (code) {
  const stack = []
  let quote = ''
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    if (quote) {
      if (ch === '\\') { i++; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue }
    if (ch === '/' && code[i + 1] === '/') { const nl = code.indexOf('\n', i); if (nl < 0) break; i = nl; continue }
    if (ch === '/' && code[i + 1] === '*') { const end = code.indexOf('*/', i + 2); if (end < 0) return false; i = end + 1; continue }
    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch)
    else if (ch === ')' || ch === ']' || ch === '}') {
      const open = stack.pop()
      if (!open || Math.abs('([{'.indexOf(open) - ')]}'.indexOf(ch)) !== 0) return false
    }
  }
  return stack.length === 0 && quote === ''
}

/** 文件开头应当长得像代码/JSON 的起点，而不是上一文件甩进来的残字。 */
function plausibleStart (rel, buf) {
  const head = buf.toString('utf8', 0, 24)
  if (rel.endsWith('.json')) return head.startsWith('{')
  if (!/\.(js|mjs|ts|tsx)$/.test(rel)) return true
  return /^(import |export |const |let |var |function |class |async |\/\/|\/\*|"use |'use |\(|!)/.test(head)
}

function accepts (rel, buf) {
  if (!plausibleStart(rel, buf)) return false
  if (rel.endsWith('.json')) {
    try { JSON.parse(buf.toString('utf8')); return true } catch { return false }
  }
  if (/\.(js|mjs|ts|tsx)$/.test(rel)) return looksComplete(buf.toString('utf8'))
  return true
}

/** 取文件内容（Buffer）。对截断/前移的条目自动回正。 */
export function readRaw (rel) {
  const { fd, base } = open()
  const node = nodeAt(rel)
  if (!node || node.files) return null
  const size = Number(node.size)
  const start = base + Number(node.offset)
  const window = Buffer.alloc(size + MAX_SHIFT)
  fs.readSync(fd, window, 0, size + MAX_SHIFT, start)
  for (let k = 0; k <= MAX_SHIFT; k++) {
    const cand = window.subarray(k, k + size)
    if (accepts(rel, cand)) return cand
  }
  return window.subarray(0, size)
}

export function readText (rel) {
  const buf = readRaw(rel)
  return buf ? buf.toString('utf8') : null
}

const invokedDirectly = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, '/')}`).href
if (invokedDirectly) {
  process.stdout.on('error', () => {});
  const [mode, arg] = process.argv.slice(2)
  if (mode === 'list') {
    const rows = walk().filter((row) => row.path.includes(arg || ''))
    console.log(rows.map((row) => `${row.path}  (${row.size}B)`).join('\n'))
    console.error(`matched ${rows.length}`)
  } else if (mode === 'cat') {
    const text = readText(arg)
    if (text === null) { console.error('not found: ' + arg); process.exit(1) }
    process.stdout.write(text)
  } else {
    console.error('usage: node tools/asar.mjs list|cat <arg>')
    process.exit(2)
  }
}
