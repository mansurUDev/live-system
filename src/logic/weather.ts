import type { Ambient } from './season'
import { ambientNow } from './season'

/**
 * Погода за окном — из Open-Meteo: бесплатно, без ключа и без регистрации.
 *
 * Координаты зашиты: приложение личное, и спрашивать у браузера разрешение
 * на геоданные ради падающего снега — несоразмерная цена. Ответ кладётся в
 * localStorage на час: погода меняется медленнее, чем открывается вкладка.
 */

/** Ташкент */
const LAT = 41.31
const LON = 69.24
const CACHE_KEY = 'sz-weather'
const TTL_MS = 60 * 60 * 1000

interface Cached {
  code: number
  at: number
}

function read(): Cached | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<Cached>
    if (typeof v.code !== 'number' || typeof v.at !== 'number') return null
    return Date.now() - v.at < TTL_MS ? { code: v.code, at: v.at } : null
  } catch {
    return null
  }
}

/** Код погоды: из кэша, иначе из сети; null — не узнали, и это не беда */
export async function weatherCode(): Promise<number | null> {
  const hit = read()
  if (hit) return hit.code
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=weather_code`
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null
    const body = (await res.json()) as { current?: { weather_code?: unknown } }
    const code = body.current?.weather_code
    if (typeof code !== 'number') return null
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ code, at: Date.now() }))
    } catch {
      /* без хранилища просто сходим в сеть ещё раз */
    }
    return code
  } catch {
    return null
  }
}

/** Что показывать сейчас: сперва по календарю, потом уточняем погодой */
export async function ambientWithWeather(now: Date = new Date()): Promise<Ambient> {
  return ambientNow(now, await weatherCode())
}
