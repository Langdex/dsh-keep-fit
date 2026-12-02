import { promises as fsp } from 'node:fs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import type { KeepFitData } from '../shared/types'
import { emptyData } from '../shared/normalize'

/**
 * 数据仓库 Access Layer：插件里唯一碰磁盘的地方。
 *
 * 职责：
 * - 找到数据文件（$DSH_HOME/keep-fit/keep-fit.json，退到 ~/.dsh/keep-fit/keep-fit.json）
 * - 读：文件不存在 → 空数据；JSON 坏了 → 备份成 .broken-时间戳 + 空数据
 * - 写：串行化 + 临时文件 rename（原子写），绝不因为并发把数据写坏
 * - 读-改-写：withData(mutate)，mutate 返回的对象就是要落盘的对象
 */

export const DATA_FILE = 'keep-fit.json'
export const DATA_DIR_NAME = 'keep-fit'

export function resolveDataDir(env: Record<string, string | undefined> = process.env): string {
  const base = (env.DSH_HOME || '').trim()
  if (base) return join(base, DATA_DIR_NAME)
  return join(homedir(), '.dsh', DATA_DIR_NAME)
}

export function windowsPath(value: string): string {
  return String(value).split('/').join('\\')
}

export interface ReadResult {
  data: KeepFitData
  /** 原文件坏了时，备份文件路径；正常读取为空串 */
  recoveredFrom: string
}

export async function readJsonFile(file: string): Promise<ReadResult> {
  let raw: string
  try {
    raw = await fsp.readFile(file, 'utf8')
  } catch (error: any) {
    if (error && error.code === 'ENOENT') return { data: emptyData(), recoveredFrom: '' }
    throw error
  }
  try {
    return { data: JSON.parse(raw) as KeepFitData, recoveredFrom: '' }
  } catch {
    const backup = `${file}.broken-${Date.now()}`
    try {
      await fsp.copyFile(file, backup)
    } catch {
      /* 备份失败也要能继续启动：至少别把进程卡死 */
    }
    return { data: emptyData(), recoveredFrom: backup }
  }
}

/** 原子写：先写同目录临时文件再 rename，掉电不会留下半截 JSON。 */
export async function writeJsonFile(file: string, data: unknown): Promise<void> {
  const dir = file.slice(0, Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')))
  await fsp.mkdir(dir, { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  await fsp.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await fsp.rename(tmp, file)
}

export interface Capabilities {
  /**
   * 读-改-写：回调收到的 data 是**归一后**的副本；
   * 回调 return 的值就是要落盘的完整数据（忘记 return 就不写盘，防止误清空）。
   */
  withData: <T>(mutate?: (data: KeepFitData) => Promise<T> | T) => Promise<T>
  dataFile: string
}

export interface CapabilityOptions {
  /** 数据目录，默认 resolveDataDir() */
  dataDir?: string
  /** 直接指定数据文件（优先于 dataDir） */
  dataFile?: string
}

export function createCapabilities(options: CapabilityOptions = {}): Capabilities {
  const dataDir = options.dataDir || resolveDataDir()
  const dataFile = options.dataFile || windowsPath(join(dataDir, DATA_FILE))
  // 串行队列：所有写操作排队，避免两个请求同时读到旧数据后互相覆盖。
  let tail: Promise<unknown> = Promise.resolve()

  const withData = <T>(mutate?: (data: KeepFitData) => Promise<T> | T): Promise<T> => {
    const run = async (): Promise<T> => {
      const { data, recoveredFrom } = await readJsonFile(dataFile)
      if (recoveredFrom) data.recoveredFrom = recoveredFrom
      const result = mutate ? await mutate(data) : (data as unknown as T)
      if (mutate && result !== undefined && result !== null) {
        const payload = result as Record<string, unknown>
        // recoveredFrom 只是给调用方看的提示，别落进文件里。
        if (payload && typeof payload === 'object' && 'recoveredFrom' in payload) {
          delete payload.recoveredFrom
        }
        await writeJsonFile(dataFile, payload)
      }
      return result
    }
    const next = tail.then(run, run)
    tail = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }

  return { withData, dataFile }
}

/** 插件资源目录：跟在 scripts/ 里发布的静态文件（icon.svg、raise-ps.ps1 等）。 */
export function resourcesDirOf(here: string): string {
  return join(here, '..', 'resources')
}

export function pathExists(file: string): boolean {
  return existsSync(file)
}
