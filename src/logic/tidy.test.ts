import { describe, expect, it } from 'vitest'
import { findPairs, keeper, merge, sameKey, sameWork, worthRenaming } from './tidy'
import type { Show } from '../types'

const show = (title: string, extra: Partial<Show> = {}): Show => ({
  id: title,
  title,
  kind: 'dorama',
  color: '#fff',
  link: '',
  season: 1,
  episode: 1,
  minute: 0,
  rating: 0,
  priority: 0,
  startedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
})

describe('чистка названия для сравнения', () => {
  it('снимает год, скобки, номера сезонов и слова для себя', () => {
    expect(sameKey('Снова моя жизнь 2022')).toBe('снова моя жизнь')
    expect(sameKey('институт исследования картофеля дорама')).toBe('институт исследования картофеля')
    expect(sameKey('Игра престолов 1-8 сезон')).toBe('игра престолов')
    expect(sameKey('Путь любви городской пары дорама (2020)')).toBe('путь любви городской пары')
  })

  it('ё и е — одна буква, иначе «Псих но всё в порядке» не найдёт себя', () => {
    expect(sameKey('всё')).toBe(sameKey('все'))
  })
})

describe('одна ли это вещь', () => {
  it('год и приписка «дорама» не делают запись другой', () => {
    expect(sameWork('Снова моя жизнь', 'Снова моя жизнь 2022')).toBe(true)
    expect(sameWork('Гипернож', 'Дорама гипернож')).toBe(true)
  })

  it('разные вещи не слипаются', () => {
    expect(sameWork('Игра престолов', 'Игра в кальмара')).toBe(false)
    expect(sameWork('Хороший доктор', 'Призрачный доктор')).toBe(false)
  })

  it('короткое название внутри длинного не считается тем же', () => {
    // иначе «Сигнал» утащил бы за собой «Сигнал любви»
    expect(sameWork('Сигнал', 'Сигнал любви')).toBe(false)
  })

  it('пустое название ни с чем не совпадает', () => {
    expect(sameWork('', 'Что угодно')).toBe(false)
  })
})

describe('какую из двух записей оставить', () => {
  it('ту, в которой больше прожито', () => {
    const fresh = show('Снова моя жизнь 2022')
    const watched = show('Снова моя жизнь', { id: 'w', season: 1, episode: 12 })
    expect(keeper(fresh, watched).keep.id).toBe('w')
    expect(keeper(watched, fresh).keep.id).toBe('w')
  })

  it('досмотренная важнее начатой', () => {
    const done = show('А', { id: 'done', finishedAt: '2026-05-05T00:00:00.000Z' })
    const started = show('А', { id: 'started', episode: 9 })
    expect(keeper(started, done).keep.id).toBe('done')
  })

  it('при равенстве — у кого название чище', () => {
    const clean = show('Снова моя жизнь', { id: 'clean' })
    const noisy = show('Снова моя жизнь 2022 дорама', { id: 'noisy', updatedAt: '2026-09-09T00:00:00.000Z' })
    expect(keeper(noisy, clean).keep.id).toBe('clean')
  })

  it('при полном равенстве — та, что свежее', () => {
    const old = show('А', { id: 'old', updatedAt: '2026-01-01T00:00:00.000Z' })
    const recent = show('А', { id: 'recent', updatedAt: '2026-09-09T00:00:00.000Z' })
    expect(keeper(old, recent).keep.id).toBe('recent')
  })

  it('из второй записи добираем то, чего нет в первой', () => {
    const keep = show('А', { id: 'k', episode: 5 })
    const drop = show('А 2022', { id: 'd', cover: 'https://x/p.jpg', rating: 9, link: 'https://x' })
    const m = merge(keep, drop)
    expect(m.id).toBe('k')
    expect(m.episode).toBe(5)
    expect(m.cover).toBe('https://x/p.jpg')
    expect(m.rating).toBe(9)
    expect(m.link).toBe('https://x')
  })

  it('своё не затирается чужим', () => {
    const keep = show('А', { cover: 'https://mine.jpg', rating: 7, link: 'https://mine' })
    const m = merge(keep, show('А 2022', { cover: 'https://other.jpg', rating: 3, link: 'https://other' }))
    expect(m.cover).toBe('https://mine.jpg')
    expect(m.rating).toBe(7)
    expect(m.link).toBe('https://mine')
  })
})

describe('пары дублей', () => {
  it('находит пару и не трогает остальных', () => {
    const list = [show('Снова моя жизнь'), show('Игра престолов 1-8 сезон'), show('Снова моя жизнь 2022')]
    const pairs = findPairs(list)
    expect(pairs).toHaveLength(1)
    expect([pairs[0]!.keep.title, pairs[0]!.drop.title].sort()).toEqual(['Снова моя жизнь', 'Снова моя жизнь 2022'])
  })

  it('одна запись не попадает в две пары', () => {
    const list = [show('Хиромия', { id: '1' }), show('Хиромия', { id: '2' }), show('Хиромия', { id: '3' })]
    const pairs = findPairs(list)
    expect(pairs).toHaveLength(1)
  })
})

describe('предлагать ли замену названия', () => {
  it('предлагает, когда каталог знает ту же вещь точнее', () => {
    // опечатка на слух: буквы почти те же, каталог знает правильное написание
    expect(worthRenaming('Хиромия', 'Хоримия')).toBe(true)
    expect(worthRenaming('Снова моя жизнь 2022', 'Снова моя жизнь')).toBe(true)
    expect(worthRenaming('институт исследования картофеля дорама', 'Институт исследования картофеля')).toBe(true)
  })

  it('молчит, когда менять нечего или нашли не то', () => {
    expect(worthRenaming('Магическая битва', 'Магическая битва')).toBe(false)
    expect(worthRenaming('Магическая битва', null)).toBe(false)
    expect(worthRenaming('Магическая битва', 'Список серий аниме о совершенно другом сериале с длинным названием и ещё словами')).toBe(false)
    expect(worthRenaming('Судья из ада', 'Ад')).toBe(false)
    // непохожее название той же длины — почти наверняка нашли не то
    expect(worthRenaming('Хороший доктор', 'Призрачный доктор')).toBe(false)
  })

  it('двух общих слов достаточно, одного — нет', () => {
    expect(worthRenaming('Путь любви городской пары', 'Любовь городской пары')).toBe(true)
  })
})
