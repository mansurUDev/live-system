import { describe, expect, it } from 'vitest'
import { ambientNow, seasonAmbient, seasonOf, weatherAmbient } from './season'

const at = (month: number, day = 15) => new Date(2026, month - 1, day)

describe('время года', () => {
  it('декабрь, январь и февраль — зима', () => {
    expect(seasonOf(at(12))).toBe('winter')
    expect(seasonOf(at(1))).toBe('winter')
    expect(seasonOf(at(2))).toBe('winter')
  })

  it('остальные месяцы распределены по сезонам', () => {
    expect(seasonOf(at(4))).toBe('spring')
    expect(seasonOf(at(7))).toBe('summer')
    expect(seasonOf(at(10))).toBe('autumn')
  })

  it('у каждого сезона своя картинка', () => {
    expect(seasonAmbient('winter')).toBe('snow')
    expect(seasonAmbient('spring')).toBe('petals')
    expect(seasonAmbient('summer')).toBe('fireflies')
    expect(seasonAmbient('autumn')).toBe('leaves')
  })
})

describe('погода', () => {
  it('снег, дождь, гроза и туман узнаются по коду', () => {
    expect(weatherAmbient(73)).toBe('snow')
    expect(weatherAmbient(86)).toBe('snow')
    expect(weatherAmbient(61)).toBe('rain')
    expect(weatherAmbient(81)).toBe('rain')
    expect(weatherAmbient(95)).toBe('storm')
    expect(weatherAmbient(48)).toBe('fog')
  })

  it('ясно и пасмурно своей картинки не просят', () => {
    expect(weatherAmbient(0)).toBeNull()
    expect(weatherAmbient(3)).toBeNull()
    expect(weatherAmbient(null)).toBeNull()
  })

  it('погода важнее календаря, но только когда ей есть что сказать', () => {
    // осенью идёт дождь — значит дождь, а не листопад
    expect(ambientNow(at(10), 63)).toBe('rain')
    // осенью ясно — возвращаемся к листопаду
    expect(ambientNow(at(10), 0)).toBe('leaves')
    // зимой без прогноза всё равно снежок
    expect(ambientNow(at(12), null)).toBe('snow')
    // и зимний дождь снега не отменяет: декабрь есть декабрь
    expect(ambientNow(at(12), 63)).toBe('snow')
    expect(ambientNow(at(1), 45)).toBe('snow')
  })
})
