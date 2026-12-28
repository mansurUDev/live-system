/**
 * Поиск обложки по названию — чистая часть, без сети и Vercel.
 *
 * Три источника, в порядке попадания по русским названиям:
 *   1. Shikimori — каталог аниме с русскими названиями и постерами;
 *   2. TMDB — фильмы, сериалы и дорамы, включая корейские, тоже по-русски;
 *      нужен бесплатный ключ в переменной TMDB_KEY, без него шаг пропускается;
 *   3. Википедия — что осталось; постеры там часто несвободные и в ответ не
 *      попадают, поэтому источник последний, а не первый.
 *
 * Разбор ответов вынесен сюда, чтобы его можно было прогнать тестами, не
 * поднимая функцию и не ходя в чужие каталоги.
 */

/**
 * Название в поиск. Из него убирается всё, чего нет в каталогах: год, слова
 * «дорама» и «сезон», номера сезонов, скобки и второе название после косой.
 */
export function searchTitle(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s*[/|]\s*.*$/, '')
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    .replace(/\d+\s*-\s*\d+/g, ' ')
    // границы слова \b в JavaScript считаются по латинице, с кириллицей они не
    // срабатывают вовсе — поэтому края слова проверяются пробелами
    .replace(/(^|\s)(дорама|аниме|сезон[а-яё]*|продолжение)(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const https = (url: unknown): string | null =>
  typeof url === 'string' && url.startsWith('https://') ? url : null

/**
 * Векторная картинка на странице — это почти всегда логотип, а не постер:
 * в рамке обложки он выглядит обрезанным куском. Лучше нарисованная обложка.
 */
const poster = (url: string | null): string | null =>
  url && !/\.svg(\?|$)/i.test(url) ? url : null

/** Что нашлось в каталоге: постер и то, как произведение называется на самом деле */
export interface Found {
  cover: string
  /** название из каталога — по нему видно, ту ли вещь нашли */
  title: string | null
}

/** Постер из ответа Shikimori: в каталоге он лежит относительным путём */
export function pickShikimori(body: unknown): Found | null {
  const first = Array.isArray(body) ? body[0] : null
  const image = (first as { image?: { original?: string } })?.image?.original
  if (typeof image !== 'string' || !image.startsWith('/')) return null
  const named = first as { russian?: unknown; name?: unknown }
  const title = typeof named.russian === 'string' && named.russian ? named.russian
    : typeof named.name === 'string' ? named.name : null
  return { cover: 'https://shikimori.one' + image, title }
}

/** Постер из ответа TMDB: путь к файлу плюс адрес их раздачи картинок */
export function pickTmdb(body: unknown): Found | null {
  const results = (body as { results?: unknown })?.results
  if (!Array.isArray(results)) return null
  for (const item of results) {
    const row = item as { poster_path?: unknown; name?: unknown; title?: unknown }
    if (typeof row.poster_path === 'string' && row.poster_path.startsWith('/')) {
      const title = typeof row.name === 'string' ? row.name : typeof row.title === 'string' ? row.title : null
      return { cover: 'https://image.tmdb.org/t/p/w500' + row.poster_path, title }
    }
  }
  return null
}

/**
 * Картинка страницы Википедии. Берётся первая по порядку выдачи страница, у
 * которой картинка вообще есть: у первой по счёту её часто нет (значения,
 * списки, дизамбиги), и из-за этого раньше терялась половина находок.
 */
export function pickWiki(body: unknown): Found | null {
  const pages = (body as { query?: { pages?: Record<string, unknown> } })?.query?.pages
  if (!pages || typeof pages !== 'object') return null
  const ordered = Object.values(pages).sort(
    (a, b) => ((a as { index?: number }).index ?? 99) - ((b as { index?: number }).index ?? 99),
  )
  for (const page of ordered) {
    const p = page as { title?: unknown; original?: { source?: string }; thumbnail?: { source?: string } }
    const url = poster(https(p.original?.source)) ?? poster(https(p.thumbnail?.source))
    if (url) return { cover: url, title: typeof p.title === 'string' ? p.title : null }
  }
  return null
}

export function shikimoriUrl(title: string): string {
  return `https://shikimori.one/api/animes?limit=1&search=${encodeURIComponent(title)}`
}

export function tmdbUrl(title: string, key: string): string {
  const q = new URLSearchParams({ api_key: key, query: title, language: 'ru-RU', include_adult: 'false' })
  return `https://api.themoviedb.org/3/search/multi?${q.toString()}`
}

export function wikiUrl(title: string, lang: 'ru' | 'en'): string {
  const q = new URLSearchParams({
    action: 'query',
    format: 'json',
    prop: 'pageimages',
    piprop: 'original|thumbnail',
    pithumbsize: '600',
    // Без этого Википедия отдаёт только свободные картинки, а постеры у неё
    // несвободные: вместо обложки приезжало фото актёра или логотип студии.
    pilicense: 'any',
    generator: 'search',
    gsrlimit: '6',
    gsrsearch: title,
    origin: '*',
  })
  return `https://${lang}.wikipedia.org/w/api.php?${q.toString()}`
}
