import { describe, expect, it } from 'vitest'
import { draftTarget, ideaCategories, planCategoryRemap, type CategoryDraft } from './ideaCategories'
import type { Idea } from '../types'

function idea(id: string, category: string): Idea {
  return { id, title: 'Идея ' + id, category, text: '', links: [], images: [], checklist: [], done: false, createdAt: '2026-12-01T10:00:00.000Z' }
}

const draft = (name: string, next = name, remove = false): CategoryDraft => ({ name, next, remove })

describe('категории идей', () => {
  it('собираются из самих идей: по алфавиту и со счётчиком', () => {
    const list = [idea('1', 'Разное'), idea('2', 'Ардуино'), idea('3', 'Покупки'), idea('4', 'Ардуино')]
    expect(ideaCategories(list)).toEqual([
      { name: 'Ардуино', count: 2 },
      { name: 'Покупки', count: 1 },
      { name: 'Разное', count: 1 },
    ])
    expect(ideaCategories([])).toEqual([])
  })
})

describe('правки окна «Категории»', () => {
  it('без правок менять нечего', () => {
    expect(planCategoryRemap([draft('Ардуино'), draft('Разное')])).toEqual({ map: {}, merges: [] })
  })

  it('переименование попадает в карту, пробелы по краям не считаются', () => {
    expect(planCategoryRemap([draft('Ардуино', '  Электроника '), draft('Разное')]).map).toEqual({ Ардуино: 'Электроника' })
  })

  it('пустое поле оставляет прежнее название', () => {
    expect(draftTarget(draft('Ардуино', '   '))).toBe('Ардуино')
    expect(planCategoryRemap([draft('Ардуино', '')]).map).toEqual({})
  })

  it('удалённая категория отдаёт идеи запасной и сливается с ней', () => {
    const plan = planCategoryRemap([draft('Покупки', 'Покупки', true), draft('Разное')])
    expect(plan.map).toEqual({ Покупки: 'Разное' })
    expect(plan.merges).toEqual([{ into: 'Разное', from: ['Покупки', 'Разное'] }])
  })

  it('два одинаковых названия — слияние, о нём известно до сохранения', () => {
    const plan = planCategoryRemap([draft('Ардуино'), draft('Электроника', 'Ардуино'), draft('Разное')])
    expect(plan.map).toEqual({ Электроника: 'Ардуино' })
    expect(plan.merges).toEqual([{ into: 'Ардуино', from: ['Ардуино', 'Электроника'] }])
  })

  it('обмен названиями — не слияние', () => {
    const plan = planCategoryRemap([draft('Ардуино', 'Покупки'), draft('Покупки', 'Ардуино')])
    expect(plan.map).toEqual({ Ардуино: 'Покупки', Покупки: 'Ардуино' })
    expect(plan.merges).toEqual([])
  })

  it('название длиннее предела режется так же, как в форме идеи', () => {
    expect(draftTarget(draft('Ардуино', 'я'.repeat(40)))).toHaveLength(24)
  })
})
