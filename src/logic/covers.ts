/**
 * Поиск обложки для записи «Смотреть».
 *
 * Запрос идёт в нашу же функцию `/api/cover`, а она — в каталог аниме или в
 * Википедию. Наружу из браузера напрямую не ходим: чужие каталоги не
 * разрешают запросы со стороннего адреса, да и код доступа светить незачем.
 */

/** Пауза между запросами: у каталога аниме лимит в три запроса в секунду */
export const COVER_GAP_MS = 400

/** Что вернул каталог: обложка и название, под которым он знает эту вещь */
export interface Found {
  cover: string
  title: string | null
}

export async function fetchCover(code: string, title: string, kind: string): Promise<Found | null> {
  if (!code || !title.trim()) return null
  try {
    const q = new URLSearchParams({ title, kind })
    const res = await fetch(`/api/cover?${q.toString()}`, { headers: { 'x-access-code': code } })
    if (!res.ok) return null
    const body = (await res.json()) as { cover?: unknown; title?: unknown }
    if (typeof body.cover !== 'string' || !body.cover.startsWith('https://')) return null
    return { cover: body.cover, title: typeof body.title === 'string' ? body.title : null }
  } catch {
    // нет сети или функция не отвечает — просто не нашли
    return null
  }
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
