import type { Show } from '../types'

/**
 * Наведение порядка в «Смотреть».
 *
 * Названия пишутся на слух и на бегу: «Силачка до бон су», «институт
 * исследования картофеля дорама», «Снова моя жизнь» и рядом «Снова моя жизнь
 * 2022» — одна и та же дорама двумя записями. Из-за этого не находятся
 * обложки и копятся дубли.
 *
 * Здесь только чистые правила: что считать одной и той же вещью, какую из
 * двух записей оставить и стоит ли предлагать замену названия. Сам поиск в
 * каталогах и подтверждение — снаружи: ни одна правка не применяется без
 * галочки хозяина.
 */

/** Слова, которые человек дописывает для себя, а каталог о них не знает */
const NOISE = /(^|\s)(дорама|дорамы|аниме|сериал|фильм|мультфильм|сезон[а-яё]*|серия|продолжение|тнт)(?=\s|$)/gi

/** Название к виду, в котором две записи можно сравнивать */
export function sameKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    .replace(/\d+\s*[-–]\s*\d+/g, ' ')
    .replace(NOISE, ' ')
    .replace(/[^a-zа-я0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Одна ли это вещь: сравниваем очищенные названия, одно внутри другого тоже считается */
export function sameWork(a: string, b: string): boolean {
  const x = sameKey(a)
  const y = sameKey(b)
  if (!x || !y) return false
  if (x === y) return true
  // «Снова моя жизнь» и «Снова моя жизнь 2022» после чистки совпадут, а вот
  // «Хороший доктор» внутри «Хороший доктор Кореи» — это уже вложение
  const [short, long] = x.length <= y.length ? [x, y] : [y, x]
  return short.length >= 8 && long.startsWith(short + ' ')
}

/** Насколько запись «прожита»: по ней и решаем, какую из двух оставить */
function weight(s: Show): number {
  let n = 0
  if (s.finishedAt) n += 8
  if (s.season > 1 || s.episode > 1 || s.minute > 0) n += 4
  if (s.rating > 0) n += 2
  if (s.cover) n += 1
  return n
}

/** Какую из двух записей оставить: ту, в которой больше прожито */
export function keeper(a: Show, b: Show): { keep: Show; drop: Show } {
  const wa = weight(a)
  const wb = weight(b)
  if (wa !== wb) return wa > wb ? { keep: a, drop: b } : { keep: b, drop: a }
  // прожито поровну — оставляем запись с более чистым названием: короткое
  // обычно и есть настоящее, а длинное — с годом и припиской «дорама»
  if (a.title.length !== b.title.length) {
    return a.title.length < b.title.length ? { keep: a, drop: b } : { keep: b, drop: a }
  }
  return (a.updatedAt ?? '') >= (b.updatedAt ?? '') ? { keep: a, drop: b } : { keep: b, drop: a }
}

/** Слияние: остаётся прожитая запись, из второй добираем то, чего в ней нет */
export function merge(keep: Show, drop: Show): Show {
  return {
    ...keep,
    ...(keep.cover ? null : drop.cover ? { cover: drop.cover } : null),
    ...(keep.link ? null : drop.link ? { link: drop.link } : null),
    rating: keep.rating || drop.rating,
  }
}

export interface Pair {
  keep: Show
  drop: Show
}

/** Пары-дубли; каждая запись попадает не больше чем в одну пару */
export function findPairs(shows: Show[]): Pair[] {
  const pairs: Pair[] = []
  const taken = new Set<string>()
  for (let i = 0; i < shows.length; i++) {
    const a = shows[i]!
    if (taken.has(a.id)) continue
    for (let j = i + 1; j < shows.length; j++) {
      const b = shows[j]!
      if (taken.has(b.id) || !sameWork(a.title, b.title)) continue
      taken.add(a.id)
      taken.add(b.id)
      pairs.push(keeper(a, b))
      break
    }
  }
  return pairs
}

/**
 * Стоит ли предлагать замену названия на найденное в каталоге.
 *
 * Молчим, когда замена ничего не меняет по сути (те же слова), когда каталог
 * ответил чем-то подозрительно длинным или совсем коротким, и когда названия
 * не похожи вовсе: такое «исправление» чаще всего означает, что нашли не ту
 * вещь, и подставлять его молча нельзя.
 */
export function worthRenaming(mine: string, found: string | null): boolean {
  if (!found) return false
  const f = found.trim()
  if (f.length < 2 || f.length > 80) return false
  if (f === mine.trim()) return false
  const a = sameKey(mine)
  const b = sameKey(f)
  if (!a || !b) return false
  // та же вещь, записанная иначе: другой регистр, приписка «дорама», год
  if (a === b || sameWork(mine, f)) return true
  // одного общего слова мало: «Хороший доктор» и «Призрачный доктор» —
  // разные дорамы, а совпадение было бы ровно наполовину
  const words = overlap(a, b)
  if (words.hit >= 2 && words.ratio >= 0.6) return true
  // опечатка на слух: «Хиромия» вместо «Хоримия» — слова не совпадут,
  // а буквы почти все те же
  // порог на глаз: «хиромия»/«хоримия» — две буквы на семь, это 0.29
  return a.length >= 5 && b.length >= 5 && distance(a, b) / Math.max(a.length, b.length) <= 0.3
}

/** Расстояние Левенштейна: на коротких названиях это копейки */
export function distance(a: string, b: string): number {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j]! + 1,
        row[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    prev = row
  }
  return prev[b.length]!
}

/** Общие слова: сколько совпало и какую долю меньшего названия это составляет */
export function overlap(a: string, b: string): { hit: number; ratio: number } {
  const wa = new Set(a.split(' ').filter((w) => w.length > 2))
  const wb = new Set(b.split(' ').filter((w) => w.length > 2))
  if (!wa.size || !wb.size) return { hit: 0, ratio: 0 }
  let hit = 0
  for (const w of wa) if (wb.has(w)) hit += 1
  return { hit, ratio: hit / Math.min(wa.size, wb.size) }
}
