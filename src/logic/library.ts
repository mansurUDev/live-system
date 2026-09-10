import { DAY_MS } from '../constants'
import { startOfDay } from './time'
import type { Book, Course, Show } from '../types'

/**
 * Разбор позиции в аудиокниге. Принимает и «3:15» (часы:минуты), и просто число
 * минут — как удобнее в момент ввода.
 */
export function parseAudio(input: string): number {
  const t = String(input).trim()
  if (!t) return 0
  if (t.includes(':')) {
    const [h, m] = t.split(':')
    return Math.max(0, (parseInt(h ?? '', 10) || 0) * 60 + (parseInt(m ?? '', 10) || 0))
  }
  const v = parseFloat(t.replace(',', '.'))
  return Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0
}

/** Минуты обратно в «3:15» */
export function fmtAudio(minutes: number): string {
  const m = Math.max(0, Math.round(minutes))
  return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0')
}

/**
 * Прогресс книги.
 *
 * Читаешь и слушаешь одно и то же произведение, поэтому берётся та позиция,
 * что дальше, а не сумма: страница 142 и минута 195 — это две отметки одного
 * пути, и настоящая та, которая ушла вперёд.
 */
export function bookProgress(b: Book): number {
  const byPage = b.pageTotal > 0 ? b.pageCur / b.pageTotal : 0
  const byAudio = b.audioTotal > 0 ? b.audioCur / b.audioTotal : 0
  return Math.max(0, Math.min(100, Math.round(Math.max(byPage, byAudio) * 100)))
}

export function courseProgress(c: Course): number {
  if (!c.sections.length) return 0
  return Math.round((c.sections.filter((s) => s.done).length / c.sections.length) * 100)
}

export type ReadingPlan =
  /** срок не задан или неизвестно общее число страниц — считать нечего */
  | { kind: 'none' }
  | { kind: 'done' }
  /** срок прошёл, а книга не дочитана */
  | { kind: 'overdue'; pagesLeft: number; daysLate: number }
  | { kind: 'ok'; pagesLeft: number; daysLeft: number; perDay: number }

/**
 * План по прочтению: сколько страниц в день нужно, чтобы успеть к сроку.
 *
 * Считается от остатка и числа оставшихся дней, а не от прошлого темпа —
 * позиция в книге хранится одна, истории чтения нет, и выдумывать по ней темп
 * было бы враньём. Сегодняшний день считается оставшимся: дочитать «сегодня»
 * значит успеть к вечеру, а не то, что срок уже прошёл.
 */
export function readingPlan(b: Book, now: number = Date.now()): ReadingPlan {
  if (!b.targetDate || b.pageTotal <= 0) return { kind: 'none' }

  const pagesLeft = Math.max(0, b.pageTotal - b.pageCur)
  if (pagesLeft === 0) return { kind: 'done' }

  const target = new Date(b.targetDate + 'T00:00:00').getTime()
  if (!Number.isFinite(target)) return { kind: 'none' }

  const days = Math.round((target - startOfDay(now)) / DAY_MS)
  if (days < 0) return { kind: 'overdue', pagesLeft, daysLate: -days }

  const daysLeft = days + 1
  return { kind: 'ok', pagesLeft, daysLeft, perDay: Math.ceil(pagesLeft / daysLeft) }
}

export interface ShowShelves {
  /** приоритет 10 — «в первую очередь», отдельный отсек над списком */
  top: Show[]
  /** остальные: приоритет по убыванию, внутри одинакового — свежее обновление выше */
  rest: Show[]
  /** «не хочу смотреть» — нижняя полка, в top/rest не попадают */
  dropped: Show[]
}

/**
 * Чем сейчас занят список: обычной категорией (null — все) или виртуальной
 * полкой. Виртуальные отдельным полем, а не строкой-категорией: свои категории
 * пользователь называет как угодно, и «Смотрю» могло бы совпасть с настоящей.
 */
export type WatchFilter = { kind: string | null } | { virtual: 'top' | 'watching' | 'finished' }

/** Досмотренное: живёт на своей полке и не мешается ни в категориях, ни в очереди */
export function isFinished(s: Show): boolean {
  return !!s.finishedAt
}

/** Уже начал смотреть — есть хоть какая-то позиция. Брошенное и досмотренное не считаются. */
export function isStarted(s: Show): boolean {
  return !s.dropped && !s.finishedAt && (s.season > 0 || s.episode > 0 || s.minute > 0)
}

/** «Мой топ» — то, что хочется больше всего; полка неудаляемая, она из приоритета */
export function isTop(s: Show): boolean {
  return !s.dropped && !s.finishedAt && s.priority === 10
}

const byFreshness = (a: Show, b: Show) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0)

/** На полке «Просмотрено» порядок задаёт дата завершения, а не последняя правка */
const byFinished = (a: Show, b: Show) => {
  const x = a.finishedAt ?? ''
  const y = b.finishedAt ?? ''
  return x < y ? 1 : x > y ? -1 : 0
}

/**
 * Что показывать в списке «Смотреть»: по категории или по виртуальной полке,
 * плюс поиск по названию. Приоритет 10 уезжает в отсек «в первую очередь»;
 * у остальных приоритет сортирует сверху вниз, а при равном — свежее
 * обновление выше: отметка позиции обновляет `updatedAt`, и «досмотрел вчера
 * серию» поднимает запись — так проще найти то, чем занят сейчас, среди давно
 * заброшенного.
 *
 * Виртуальные полки — плоский список по свежести: они и так собраны по одному
 * признаку, делить их ещё и на отсеки значит прятать то, ради чего открывали.
 */
export function visibleShows(shows: Show[], query: string, filter: WatchFilter): ShowShelves {
  const q = query.trim().toLowerCase()
  const found = (list: Show[]) => list.filter((s) => !q || s.title.toLowerCase().includes(q))

  if ('virtual' in filter) {
    if (filter.virtual === 'finished') {
      return { top: [], rest: found(shows.filter(isFinished)).sort(byFinished), dropped: [] }
    }
    const picked = shows.filter(filter.virtual === 'top' ? isTop : isStarted)
    return { top: [], rest: found(picked).sort(byFreshness), dropped: [] }
  }

  const matches = found(
    shows.filter((s) => !s.finishedAt && (filter.kind === null || s.kind === filter.kind)),
  )
  const alive = matches.filter((s) => !s.dropped)
  return {
    top: alive.filter((s) => s.priority === 10).sort(byFreshness),
    rest: alive
      .filter((s) => s.priority < 10)
      .sort((a, b) => b.priority - a.priority || byFreshness(a, b)),
    dropped: matches.filter((s) => s.dropped).sort(byFreshness),
  }
}

/**
 * Что написать в пустой полке.
 *
 * «Ничего не нашлось» годится только для поиска: у полки «Смотрю» пусто не
 * потому, что запрос неудачный, а потому что ничего не начато — и человеку
 * нужно сказать именно это, а не заставлять гадать, сломался ли фильтр.
 */
export function emptyText(filter: WatchFilter): string {
  if ('virtual' in filter) {
    if (filter.virtual === 'watching') {
      return 'Ничего не начато — отметь серию или минуту в карточке, и запись появится здесь'
    }
    if (filter.virtual === 'finished') {
      return 'Пока ничего не досмотрено — нажми «Досмотрел» в карточке, и запись переедет сюда'
    }
    return 'Пока ничего с «хочу: 10» — поставь приоритет в карточке, и запись попадёт сюда'
  }
  return filter.kind === null ? 'Ничего не нашлось — попробуй другой запрос' : 'В этой категории пока пусто'
}

/**
 * С чего открывается вкладка: с «Смотрю» — обычно возвращаешься досмотреть
 * начатое. Если ничего не начато, показывается категория последней правки.
 */
export function defaultWatchFilter(shows: Show[]): WatchFilter {
  if (shows.some(isStarted)) return { virtual: 'watching' }
  return { kind: lastUpdatedKind(shows) }
}

/** Категория самой свежей записи — с неё открывается вкладка «Смотреть» */
export function lastUpdatedKind(shows: Show[]): string | null {
  let best: Show | null = null
  for (const s of shows) {
    if (s.dropped || s.finishedAt) continue
    if (!best || s.updatedAt > best.updatedAt) best = s
  }
  return best ? best.kind : null
}
