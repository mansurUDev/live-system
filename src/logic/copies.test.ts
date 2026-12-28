import { describe, expect, it } from 'vitest'
import { copyAge, dueForCopy, keepLatest, KEEP, WEEK_MS } from './copies'

describe('своя копия данных', () => {
  it('первая копия делается сразу, следующая — через неделю', () => {
    const now = Date.UTC(2026, 11, 28)
    expect(dueForCopy(null, now)).toBe(true)
    expect(dueForCopy(now - WEEK_MS + 1000, now)).toBe(false)
    expect(dueForCopy(now - WEEK_MS, now)).toBe(true)
  })

  it('переведённые назад часы не заставляют копировать каждый запуск', () => {
    const now = Date.UTC(2026, 11, 28)
    expect(dueForCopy(now + WEEK_MS, now)).toBe(false)
  })

  it('держим четыре свежих копии, остальные под нож', () => {
    const list = [1, 2, 3, 4, 5, 6].map((n) => ({ at: n * 1000 }))
    const { stay, drop } = keepLatest(list)
    expect(stay.map((c) => c.at)).toEqual([6000, 5000, 4000, 3000])
    expect(drop.map((c) => c.at)).toEqual([2000, 1000])
    expect(stay).toHaveLength(KEEP)
  })

  it('когда копий меньше лимита, удалять нечего', () => {
    const { stay, drop } = keepLatest([{ at: 10 }, { at: 20 }])
    expect(stay).toHaveLength(2)
    expect(drop).toEqual([])
  })
})

describe('возраст копии', () => {
  const day = 24 * 60 * 60 * 1000
  const now = new Date('2026-12-28T15:00:00+05:00').getTime()

  it('говорит по-человечески', () => {
    expect(copyAge(null, now)).toBeNull()
    expect(copyAge(now - 60_000, now)).toBe('сегодня')
    expect(copyAge(now - day, now)).toBe('вчера')
    expect(copyAge(now - 5 * day, now)).toBe('5 дней назад')
    expect(copyAge(now - 2 * day, now)).toBe('2 дня назад')
  })

  it('считает по календарным дням, а не по часам', () => {
    // копия в 23:00 вчера — это «вчера», даже если прошло четыре часа
    const lateYesterday = new Date('2026-12-27T23:00:00+05:00').getTime()
    expect(copyAge(lateYesterday, new Date('2026-12-28T03:00:00+05:00').getTime())).toBe('вчера')
  })
})
