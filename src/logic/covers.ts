/**
 * Поиск обложки для записи «Смотреть».
 *
 * Запрос идёт в нашу же функцию `/api/cover`, а она — в каталог аниме или в
 * Википедию. Наружу из браузера напрямую не ходим: чужие каталоги не
 * разрешают запросы со стороннего адреса, да и код доступа светить незачем.
 */

/** Пауза между запросами: у каталога аниме лимит в три запроса в секунду */
export const COVER_GAP_MS = 400

export async function fetchCover(code: string, title: string, kind: string): Promise<string | null> {
  if (!code || !title.trim()) return null
  try {
    const q = new URLSearchParams({ title, kind })
    const res = await fetch(`/api/cover?${q.toString()}`, { headers: { 'x-access-code': code } })
    if (!res.ok) return null
    const body = (await res.json()) as { cover?: unknown }
    return typeof body.cover === 'string' && body.cover.startsWith('https://') ? body.cover : null
  } catch {
    // нет сети или функция не отвечает — просто не нашли
    return null
  }
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
