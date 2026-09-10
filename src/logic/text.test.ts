import { describe, expect, it } from 'vitest'
import { findDuplicate, normTitle, sameTitle } from './text'

describe('сравнение названий — защита от дублей', () => {
  it('регистр, лишние пробелы и хвостовая пунктуация не отличают названия', () => {
    expect(sameTitle('Хиромия', 'хиромия')).toBe(true)
    expect(sameTitle('  Хиромия  ', 'Хиромия')).toBe(true)
    expect(sameTitle('Игра   в четыре руки', 'Игра в четыре руки')).toBe(true)
    expect(sameTitle('Хиромия.', 'Хиромия')).toBe(true)
    expect(sameTitle('Я не робот!', 'Я не робот')).toBe(true)
  })

  it('ё и е — одно название', () => {
    expect(sameTitle('Чёрное зеркало', 'Черное зеркало')).toBe(true)
    expect(normTitle('Ёжик')).toBe('ежик')
  })

  it('пустое ни с чем не совпадает — иначе дублем стало бы всё', () => {
    expect(sameTitle('', '')).toBe(false)
    expect(sameTitle('   ', 'Книга')).toBe(false)
    expect(findDuplicate('  ', ['Книга'])).toBeNull()
  })

  it('разные названия не дубли', () => {
    expect(sameTitle('Хиромия', 'Хиромантия')).toBe(false)
    expect(sameTitle('Тоникава', 'Тоникава 2')).toBe(false)
  })

  it('findDuplicate возвращает название как записано в списке', () => {
    expect(findDuplicate('атомные привычки', ['Выгорание', 'Атомные привычки'])).toBe('Атомные привычки')
    expect(findDuplicate('Новая книга', ['Выгорание'])).toBeNull()
  })
})
