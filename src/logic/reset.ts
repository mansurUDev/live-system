import type { Doc, Habit } from '../types'

/**
 * «Начать заново» — что предлагать по умолчанию.
 *
 * Сбрасываются только колесо, привычки и планка дохода с суммами на руках.
 * Привычки, похожие на учёбу (урок Udemy, курс, английский), по умолчанию
 * остаются: их просили сохранить. Обязательные траты, долги, дни рождения,
 * напоминания, библиотека, идеи и трекер сброс не трогает вовсе — это
 * проверяется в migration.test.ts.
 */
export const KEEP_HINT = /udemy|урок|курс|англ|english|учёб|учеб/i

export interface ResetChoice {
  wheel: boolean
  finance: boolean
  habitsKeep: string[]
}

export function defaultKeptHabits(habits: Habit[]): string[] {
  return habits.filter((h) => KEEP_HINT.test(h.name + ' ' + h.note)).map((h) => h.id)
}

export function defaultResetChoice(doc: Doc): ResetChoice {
  return {
    wheel: doc.sectors.length > 0,
    finance: doc.fin.goal > 0 || doc.fin.onHand > 0 || doc.fin.got > 0 || doc.fin.cushion > 0,
    habitsKeep: defaultKeptHabits(doc.habits),
  }
}

/** Есть ли что сбрасывать — иначе экран «Начать заново» не показывается сам */
export function hasOldModules(doc: Doc): boolean {
  return doc.sectors.length > 0 || doc.habits.length > 0 || doc.fin.goal > 0 || doc.fin.onHand > 0 || doc.fin.got > 0
}
