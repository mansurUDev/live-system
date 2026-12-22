import { IDEA_CATEGORY_FALLBACK, MAX_IDEA_CATEGORY } from '../constants'
import type { Idea } from '../types'

export interface IdeaCategory {
  name: string
  count: number
}

/** Категории идей по алфавиту, с числом идей в каждой */
export function ideaCategories(ideas: readonly Idea[]): IdeaCategory[] {
  const counts = new Map<string, number>()
  for (const i of ideas) counts.set(i.category, (counts.get(i.category) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
}

/** Строка окна «Категории»: что было, что набрано и помечена ли на удаление */
export interface CategoryDraft {
  name: string
  next: string
  remove: boolean
}

export interface CategoryPlan {
  /** прежнее название → новое; только изменившиеся */
  map: Record<string, string>
  /** прежние названия, которые после сохранения окажутся одной категорией */
  merges: { into: string; from: string[] }[]
}

/** Во что превратится категория: удалённая отдаёт идеи запасной, пустое поле ничего не меняет */
export function draftTarget(d: CategoryDraft): string {
  if (d.remove) return IDEA_CATEGORY_FALLBACK
  return d.next.trim().slice(0, MAX_IDEA_CATEGORY) || d.name
}

/**
 * Что получится из правок окна «Категории».
 *
 * Категорий как отдельного списка в документе нет — это поле идеи, поэтому
 * «переименовать» значит переписать его у всех идей категории, а совпавшие
 * названия сливаются сами. О слиянии надо сказать до сохранения: разделить
 * категории обратно будет уже нечем.
 */
export function planCategoryRemap(drafts: readonly CategoryDraft[]): CategoryPlan {
  const map: Record<string, string> = {}
  const byTarget = new Map<string, string[]>()
  for (const d of drafts) {
    const to = draftTarget(d)
    if (to !== d.name) map[d.name] = to
    byTarget.set(to, [...(byTarget.get(to) ?? []), d.name])
  }
  const merges = [...byTarget]
    .filter(([, from]) => from.length > 1)
    .map(([into, from]) => ({ into, from }))
  return { map, merges }
}
