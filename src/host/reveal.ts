import { execFile, spawn } from 'node:child_process'
import { promises as fsp } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { windowsPath } from './storage'

/**
 * 在系统文件管理器里定位文件或目录。
 *
 * Windows 交给同目录的 raise-ps.ps1：用资源管理器打开**目录**并选中文件，再尽力置前。
 * 为什么不直接用 explorer /select：用户把 .json 的默认程序设成编辑器时，让 explorer 打开
 * 文件本身会被编辑器接管；而且 explorer 自己开的新窗口经常落在后台。
 *
 * macOS 用 open -R，Linux 用 xdg-open；spawn detached + unref，不阻塞请求。
 */

/** 资源管理器打开脚本名：跟着插件包一起发布，和 index.js 放在同一目录。 */
export const REVEAL_PS1_NAME = 'raise-ps.ps1'

/** 当前模块所在的插件目录（esbuild 产出的 index.js 与 raise-ps.ps1 同目录）。 */
export function moduleDir(moduleUrl: string): string {
  return dirname(fileURLToPath(moduleUrl))
}

export interface RevealResult {
  launched: boolean
  error: string
}

function runPowerShellScript(script: string, args: string[]): Promise<RevealResult> {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', windowsPath(script), ...args],
      { timeout: 15000, windowsHide: true, encoding: 'utf8' },
      (error, stdout, stderr) => {
        // PowerShell 的 stderr 是 UTF-8 字节，用 latin1 解码会变乱码：统一按 Buffer → utf8 还原。
        const detail = error ? Buffer.from(stderr || '', 'latin1').toString('utf8').trim() || error.message : ''
        resolve({ launched: !error, error: detail })
      },
    )
  })
}

function spawnDetached(command: string, args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    let child: ReturnType<typeof spawn>
    try {
      child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true })
    } catch {
      // 没有图形环境或命令不存在时，前端只提示路径，不把它当成写数据失败。
      resolve(false)
      return
    }
    // 真正的问题（命令不存在）走 'error' 事件；explorer 以退出码 1 结束表示“参数被接受了”，不算失败。
    const timer = setTimeout(() => resolve(true), 1200)
    child.once('error', () => {
      clearTimeout(timer)
      resolve(false)
    })
    child.once('spawn', () => {
      clearTimeout(timer)
      resolve(true)
    })
    child.unref()
  })
}

/**
 * 打开资源管理器并选中文件（focusFile 为空时只打开目录）。
 * @param revealScript raise-ps.ps1 的绝对路径
 */
export async function launchReveal(dir: string, focusFile: string, revealScript: string): Promise<RevealResult> {
  if (process.platform === 'win32') {
    const args = ['-Target', windowsPath(dir)]
    if (focusFile) args.push('-Focus', windowsPath(focusFile))
    return runPowerShellScript(revealScript, args)
  }
  const [command, commandArgs] =
    process.platform === 'darwin' ? ['open', ['-R', focusFile || dir]] : ['xdg-open', [dir]]
  return { launched: await spawnDetached(command, commandArgs), error: '' }
}

/** 数据目录是否存在（用于“打开文件”时判断是否已经落过盘）。 */
export async function pathExists(target: string): Promise<boolean> {
  try {
    await fsp.access(target)
    return true
  } catch {
    return false
  }
}

export { basename, join }
