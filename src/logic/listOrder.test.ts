import { describe, expect, it } from 'vitest'
import { moveTo } from './listOrder'

const list = (...ids: string[]) => ids.map((id) => ({ id }))
const ids = (xs: { id: string }[]) => xs.map((x) => x.id)

describe('moveTo — ручной порядок списка', () => {
  const all = list('a', 'b', 'c', 'd')
  const scope = ids(all)

  it('поднимает запись наверх и опускает вниз', () => {
    expect(ids(moveTo(all, scope, 'c', 0))).toEqual(['c', 'a', 'b', 'd'])
    expect(ids(moveTo(all, scope, 'a', 3))).toEqual(['b', 'c', 'd', 'a'])
  })

  it('индекс за краем прижимается к концу списка', () => {
    expect(ids(moveTo(all, scope, 'a', 99))).toEqual(['b', 'c', 'd', 'a'])
    expect(ids(moveTo(all, scope, 'd', -5))).toEqual(['d', 'a', 'b', 'c'])
  })

  it('на своё же место — тот же массив, без лишней правки документа', () => {
    expect(moveTo(all, scope, 'b', 1)).toBe(all)
    expect(moveTo(all, scope, 'нет такой', 0)).toBe(all)
  })

  it('записи вне scope остаются на своих местах', () => {
    // видимы только a и c: перестановка не должна двигать b и d
    const visible = ['a', 'c']
    expect(ids(moveTo(all, visible, 'c', 0))).toEqual(['c', 'b', 'a', 'd'])
  })
})
