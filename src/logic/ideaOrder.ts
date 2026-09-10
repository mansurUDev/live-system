import type { Idea } from '../types'
import { moveTo } from './listOrder'

/**
 * Порядок идей — это приоритет, и задаёт его человек: перетаскиванием и
 * звездой. Никакой автоматической сортировки нет, порядок массива и есть
 * порядок на экране, поэтому карточка после перетаскивания остаётся ровно
 * там, куда её положили.
 */

/**
 * Перенос идеи на позицию `index` внутри видимого набора `scope` — общий
 * `moveTo`, потому что то же правило работает и для книг.
 */
export function moveIdeaTo(ideas: Idea[], scope: readonly string[], id: string, index: number): Idea[] {
  return moveTo(ideas, scope, id, index)
}

/**
 * Звезда: отмечает приоритет и поднимает идею наверх — ровно то, чего от неё
 * ждут. Снятие звезды карточку не двигает: она уже там, где человек привык её
 * видеть, и прыжок вниз был бы неожиданностью.
 */
export function toggleIdeaPin(ideas: Idea[], id: string): Idea[] {
  const from = ideas.findIndex((x) => x.id === id)
  if (from === -1) return ideas

  const idea = ideas[from]!
  if (idea.pinned) {
    const { pinned: _drop, ...rest } = idea
    return ideas.toSpliced(from, 1, rest)
  }
  return ideas.toSpliced(from, 1).toSpliced(0, 0, { ...idea, pinned: true })
}
