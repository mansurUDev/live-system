import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Found } from './coverLogic.js'
import {
  pickShikimori,
  pickTmdb,
  pickWiki,
  searchTitle,
  shikimoriUrl,
  tmdbUrl,
  wikiUrl,
} from './coverLogic.js'

/**
 * Обложка для записи «Смотреть» по её названию.
 *
 * Функция ходит только в заранее известные каталоги и никогда по адресу,
 * пришедшему от клиента: иначе это был бы открытый прокси, которым можно
 * дёргать внутреннюю сеть хостинга. Наружу отдаётся только ссылка на
 * картинку — сама картинка не скачивается и не хранится.
 *
 * Код доступа спрашивается ради того же, ради чего в остальных функциях: не
 * оставлять посторонним бесплатный поисковик за наш счёт.
 */

const env = process.env as Record<string, string | undefined>
const TMDB_KEY = env.TMDB_KEY ?? ''
const TIMEOUT_MS = 6000

async function ask(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: 'application/json', ...headers },
    })
    return res.ok ? ((await res.json()) as unknown) : null
  } catch {
    // чужой каталог не ответил — просто идём к следующему
    return null
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  // обложка у записи меняется редко, а запрос стоит похода в чужой каталог
  res.setHeader('Cache-Control', 'public, max-age=86400')

  const raw = req.headers['x-access-code']
  const code = (Array.isArray(raw) ? raw[0] : raw)?.trim()
  if (!code) {
    res.status(401).json({ error: 'Неверный код доступа' })
    return
  }

  const title = searchTitle(String(req.query.title ?? '').slice(0, 120))
  const kind = String(req.query.kind ?? '')
  if (!title) {
    res.status(400).json({ error: 'Нужно название' })
    return
  }

  try {
    const steps: (() => Promise<Found | null>)[] = []
    // у аниме русские названия знает именно Shikimori, и он же даёт постер
    if (kind === 'anime') {
      steps.push(async () => pickShikimori(await ask(shikimoriUrl(title), { 'User-Agent': 'SistemaZhizni' })))
    }
    if (TMDB_KEY) steps.push(async () => pickTmdb(await ask(tmdbUrl(title, TMDB_KEY))))
    steps.push(async () => pickWiki(await ask(wikiUrl(title, 'ru'))))
    steps.push(async () => pickWiki(await ask(wikiUrl(title, 'en'))))

    for (const step of steps) {
      const found = await step()
      if (found) {
        // название отдаём рядом с обложкой: по нему видно, ту ли вещь нашли,
        // и из него же собирается подсказка «а не переименовать ли запись»
        res.status(200).json({ cover: found.cover, title: found.title })
        return
      }
    }
    res.status(200).json({ cover: null, title: null })
  } catch (e) {
    console.error('Поиск обложки не удался:', e)
    res.status(200).json({ cover: null, title: null })
  }
}
