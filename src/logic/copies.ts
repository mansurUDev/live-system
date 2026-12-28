import { normalize } from './normalize'
import { plural, startOfDay } from './time'
import type { Doc } from '../types'

/**
 * Своя копия данных раз в неделю.
 *
 * Облако однажды замолчало почти на месяц, и всё это время было неясно, целы
 * ли данные. Поэтому приложение само откладывает копию документа на это же
 * устройство — отдельно от рабочих данных, в IndexedDB: там не тесно и она
 * не мешает горячему пути сохранения, который живёт в localStorage.
 *
 * Копий хранится четыре: это месяц истории, а большего от «на всякий случай»
 * и не нужно — за настоящим бэкапом есть «Скачать файл».
 */

const DB_NAME = 'sz-copies'
const STORE = 'copies'
/** Сколько копий держим: четыре недели истории */
export const KEEP = 4
const DAY_MS = 24 * 60 * 60 * 1000
export const WEEK_MS = 7 * DAY_MS

export interface CopyInfo {
  /** когда сделана, мс */
  at: number
  bytes: number
}

/** Пора ли делать копию: раз в неделю, и сразу — если копий ещё нет */
export function dueForCopy(lastAt: number | null, now: number = Date.now()): boolean {
  if (lastAt === null) return true
  // часы могли перевести назад: тогда ждём, а не делаем копию каждый запуск
  return now - lastAt >= WEEK_MS
}

/** «сегодня», «вчера», «5 дней назад» — возраст последней копии в строке «Ещё» */
export function copyAge(at: number | null, now: number = Date.now()): string | null {
  if (at === null) return null
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS)
  if (days <= 0) return 'сегодня'
  if (days === 1) return 'вчера'
  return `${days} ${plural(days, 'день', 'дня', 'дней')} назад`
}

/** Какие копии оставить: самые свежие, остальные под нож */
export function keepLatest<T extends { at: number }>(list: T[], keep: number = KEEP): { stay: T[]; drop: T[] } {
  const sorted = [...list].sort((a, b) => b.at - a.at)
  return { stay: sorted.slice(0, keep), drop: sorted.slice(keep) }
}

function open(): Promise<IDBDatabase | null> {
  return new Promise((done) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'at' })
      }
      req.onsuccess = () => done(req.result)
      req.onerror = () => done(null)
    } catch {
      // приватный режим или запрещённое хранилище — живём без копий
      done(null)
    }
  })
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return new Promise((done) => {
    try {
      const req = run(db.transaction(STORE, mode).objectStore(STORE))
      req.onsuccess = () => done(req.result)
      req.onerror = () => done(null)
    } catch {
      done(null)
    }
  })
}

/** Список копий, свежие сверху; без самих документов — они тяжёлые */
export async function listCopies(): Promise<CopyInfo[]> {
  const db = await open()
  if (!db) return []
  const all = await tx<{ at: number; bytes: number }[]>(db, 'readonly', (s) => s.getAll() as IDBRequest<{ at: number; bytes: number }[]>)
  db.close()
  return (all ?? []).map((c) => ({ at: c.at, bytes: c.bytes })).sort((a, b) => b.at - a.at)
}

/** Отложить копию и подчистить лишние. Возвращает время копии или null */
export async function saveCopy(doc: Doc, now: number = Date.now()): Promise<number | null> {
  const db = await open()
  if (!db) return null
  const json = JSON.stringify(doc)
  const saved = await tx(db, 'readwrite', (s) => s.put({ at: now, bytes: json.length, json }))
  if (saved === null) {
    db.close()
    return null
  }
  const all = await tx<{ at: number }[]>(db, 'readonly', (s) => s.getAll() as IDBRequest<{ at: number }[]>)
  for (const old of keepLatest(all ?? []).drop) await tx(db, 'readwrite', (s) => s.delete(old.at))
  db.close()
  return now
}

/** Документ из копии — через ту же нормализацию, что и импорт файла */
export async function readCopy(at: number, now: number = Date.now()): Promise<Doc | null> {
  const db = await open()
  if (!db) return null
  const row = await tx<{ json?: string }>(db, 'readonly', (s) => s.get(at) as IDBRequest<{ json?: string }>)
  db.close()
  if (!row?.json) return null
  try {
    const raw: unknown = JSON.parse(row.json)
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { sectors?: unknown }).sectors)) return null
    return normalize(raw, now)
  } catch {
    return null
  }
}
