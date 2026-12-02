import { promises as fsp } from 'node:fs'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import type { KeepFitData } from '../shared/types'
import { emptyData } from '../shared/normalize'

/**
 * 数据仓库 Access Layer：插件里唯一碰磁盘的地方。
 *
 * 职责：
 * - 找到数据文件（$DSH_HOME/dsh-keep-fit/dsh-keep-fit.json，退到 ~/.dsh/dsh-keep-fit/dsh-keep-fit.json）
 * - 读：文件不存在 → 空数据；JSON 坏了 → 备份成 .broken-时间戳 + 空数据
 * - 写：串行化 + 临时文件 rename（原子写），绝不因为并发把数据写坏
 * - 读-改-写：withData(mutate)，mutate 返回的对象就是要落盘的对象
 */

export const DATA_FILE = 'dsh-keep-fit.json'
export const DATA_DIR_NAME = 'dsh-keep-fit'

/**
 * 插件 ID 从 keep-fit 改成 dsh-keep-fit 之前的数据位置。
 * 只在迁移时读取，新名字生效后这里不会再被写入。
 */
export const LEGACY_DATA_FILE = 'keep-fit.json'
export const LEGACY_DATA_DIR_NAME = 'keep-fit'

export function resolveDataDir(env: Record<string, string | undefined> = process.env): string {
  const base = (env.DSH_HOME || '').trim()
  if (base) return join(base, DATA_DIR_NAME)
  return join(homedir(), '.dsh', DATA_DIR_NAME)
}

/**
 * 一次性搬迁旧数据目录：插件改名后数据目录跟着从 `keep-fit` 变成 `dsh-keep-fit`，
 * 老用户不该因为改名丢历史。规则：
 * - 新文件已存在 → 什么都不做（不覆盖正在用的数据）
 * - 旧文件存在 → 复制到新位置，旧文件原地保留（当备份，不删用户的东西）
 * - 都不存在 → 空数据起步
 * 返回被搬迁的旧文件路径，没搬返回空串。
 */
export async function migrateLegacyData(dataDir: string, dataFile: string): Promise<string> {
  try {
    if (existsSync(dataFile)) return ''
    const legacyDir = join(dirname(dataDir), LEGACY_DATA_DIR_NAME)
    const legacyFile = join(legacyDir, LEGACY_DATA_FILE)
    if (!existsSync(legacyFile)) return ''
    await fsp.mkdir(dataDir, { recursive: true })
    await fsp.copyFile(legacyFile, dataFile)
    return legacyFile
  } catch {
    // 迁移失败不该挡住启动：读不到就按空数据走，用户还能重新打卡。
    return ''
  }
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
  // 旧目录迁移只尝试一次（进程内），失败也不重复尝试。
  let migrationTried = false

  const withData = <T>(mutate?: (data: KeepFitData) => Promise<T> | T): Promise<T> => {
    const run = async (): Promise<T> => {
      if (!migrationTried) {
        migrationTried = true
        const movedFrom = await migrateLegacyData(dataDir, dataFile)
        if (movedFrom) {
          try {
            console.info(`[dsh-keep-fit] 已把旧数据迁移到新目录：${movedFrom} → ${dataFile}`)
          } catch {
            /* 日志失败不影响业务 */
          }
        }
      }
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
