/**
 * Ручной порядок списка: порядок массива и есть порядок на экране, никакой
 * автоматической сортировки. Общий код для идей и книг — правило одно, а
 * списки разные.
 */

/**
 * Перенос записи на позицию `index` внутри видимого набора `scope`.
 *
 * Список бывает отфильтрован, а хранится он одним массивом. Скрытые записи не
 * должны переезжать из-за чужой перестановки, поэтому переставляются только те
 * позиции массива, которые заняты видимыми: места сохраняются, а по местам
 * раскладывается новый порядок видимых.
 */
export function moveTo<T extends { id: string }>(
  list: T[],
  scope: readonly string[],
  id: string,
  index: number,
): T[] {
  const inScope = new Set(scope)
  // позиции в массиве, занятые видимыми записями, в порядке самого массива
  const slots: number[] = []
  for (let i = 0; i < list.length; i++) if (inScope.has(list[i]!.id)) slots.push(i)

  const visible = slots.map((i) => list[i]!)
  const from = visible.findIndex((x) => x.id === id)
  if (from === -1) return list

  const to = Math.max(0, Math.min(index, visible.length - 1))
  if (to === from) return list

  const reordered = visible.toSpliced(from, 1).toSpliced(to, 0, visible[from]!)

  const out = [...list]
  slots.forEach((pos, k) => {
    out[pos] = reordered[k]!
  })
  return out
}
