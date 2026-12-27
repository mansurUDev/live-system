/**
 * Время года и погода за окном — чем дышит фон приложения.
 *
 * Правило простое: если за окном что-то происходит (дождь, снег, гроза,
 * туман), показываем это; если погода спокойная — показываем время года.
 * Зимой при ясном небе всё равно идёт редкий снежок: это декабрь, и так
 * приятнее.
 */

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'

/** Что рисует фон */
export type Ambient = 'snow' | 'rain' | 'storm' | 'fog' | 'leaves' | 'petals' | 'fireflies' | 'stars'

export function seasonOf(date: Date): Season {
  const m = date.getMonth() + 1
  if (m === 12 || m <= 2) return 'winter'
  if (m <= 5) return 'spring'
  if (m <= 8) return 'summer'
  return 'autumn'
}

/** Чем занят фон, когда с погодой всё спокойно */
export function seasonAmbient(season: Season): Ambient {
  if (season === 'winter') return 'snow'
  if (season === 'spring') return 'petals'
  if (season === 'summer') return 'fireflies'
  return 'leaves'
}

/**
 * Код погоды Open-Meteo (стандарт ВМО) в то, что видно на экране.
 * null — погода спокойная, фон отдаётся времени года.
 */
export function weatherAmbient(code: number | null): Ambient | null {
  if (code === null || !Number.isFinite(code)) return null
  if (code >= 95) return 'storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if (code === 45 || code === 48) return 'fog'
  // 0–3 — от ясного до пасмурного: своей картинки не просит
  return null
}

/**
 * Итог: что показывать прямо сейчас.
 *
 * Зима — особый случай: снег идёт всегда, что бы ни передавал прогноз.
 * В Ташкенте декабрьский дождь обычнее снега, но смотреть зимой на дождь
 * в приложении незачем — снег и снеговики под ним и есть вся затея.
 */
export function ambientNow(date: Date, code: number | null): Ambient {
  const season = seasonOf(date)
  if (season === 'winter') return 'snow'
  return weatherAmbient(code) ?? seasonAmbient(season)
}

/** Подпись для настроек и подсказок */
export const AMBIENT_LABEL: Record<Ambient, string> = {
  snow: 'снег',
  rain: 'дождь',
  storm: 'гроза',
  fog: 'туман',
  leaves: 'листопад',
  petals: 'лепестки',
  fireflies: 'светлячки',
  stars: 'звёздная пыль',
}
