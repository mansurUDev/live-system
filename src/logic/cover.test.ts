import { describe, expect, it } from 'vitest'
import {
  pickShikimori,
  pickTmdb,
  pickWiki,
  searchTitle,
  shikimoriUrl,
  tmdbUrl,
  wikiUrl,
} from '../../api/coverLogic'

describe('название в поиск обложки', () => {
  it('убирает год, скобки, номера сезонов и слова, которых нет в каталогах', () => {
    expect(searchTitle('Снова моя жизнь 2022')).toBe('Снова моя жизнь')
    expect(searchTitle('Путь любви городской пары дорама (2020)')).toBe('Путь любви городской пары')
    expect(searchTitle('Игра престолов 1-8 сезон')).toBe('Игра престолов')
    expect(searchTitle('Токийские мстители (продолжение)')).toBe('Токийские мстители')
    expect(searchTitle('Стойкий доктор / Доктор на грани')).toBe('Стойкий доктор')
  })

  it('обычное название не трогает', () => {
    expect(searchTitle('Магическая битва')).toBe('Магическая битва')
  })
})

describe('разбор ответов каталогов', () => {
  it('Shikimori: относительный путь достраивается до адреса', () => {
    expect(pickShikimori([{ image: { original: '/system/animes/original/33.jpg' }, russian: 'Хоримия', name: 'Horimiya' }])).toEqual({
      cover: 'https://shikimori.one/system/animes/original/33.jpg',
      title: 'Хоримия',
    })
    // русского названия может не быть — тогда годится оригинальное
    expect(pickShikimori([{ image: { original: '/a.jpg' }, name: 'Horimiya' }])?.title).toBe('Horimiya')
    expect(pickShikimori([])).toBeNull()
    expect(pickShikimori({ image: { original: '/x.jpg' } })).toBeNull()
  })

  it('TMDB: берётся первый результат с постером', () => {
    const body = { results: [{ poster_path: null }, { poster_path: '/abc.jpg' }] }
    expect(pickTmdb(body)).toEqual({ cover: 'https://image.tmdb.org/t/p/w500/abc.jpg', title: null })
    expect(pickTmdb({ results: [{ poster_path: '/a.jpg', name: 'Силачка До Бон Сун' }] })?.title).toBe('Силачка До Бон Сун')
    expect(pickTmdb({ results: [] })).toBeNull()
  })

  it('Википедия: берётся первая по выдаче страница, у которой картинка есть', () => {
    const body = {
      query: {
        pages: {
          '1': { index: 1, title: 'Список серий' },
          '2': { index: 2, title: 'Игра престолов', original: { source: 'https://upload.wikimedia.org/poster.jpg' } },
        },
      },
    }
    expect(pickWiki(body)).toEqual({ cover: 'https://upload.wikimedia.org/poster.jpg', title: 'Игра престолов' })
    expect(pickWiki({ query: { pages: { '1': { index: 1 } } } })).toBeNull()
  })

  it('логотип в векторе не годится в обложку', () => {
    const body = {
      query: {
        pages: {
          '1': { index: 1, original: { source: 'https://upload.wikimedia.org/logo.svg' } },
          '2': { index: 2, original: { source: 'https://upload.wikimedia.org/poster.jpg' } },
        },
      },
    }
    expect(pickWiki(body)?.cover).toBe('https://upload.wikimedia.org/poster.jpg')
    expect(pickWiki({ query: { pages: { '1': { index: 1, original: { source: 'https://a/b.svg?x=1' } } } } })).toBeNull()
  })

  it('чужой http вместо https не проходит', () => {
    expect(pickWiki({ query: { pages: { '1': { index: 1, original: { source: 'http://a/b.jpg' } } } } })).toBeNull()
  })

  it('адреса запросов собираются с названием внутри', () => {
    expect(shikimoriUrl('Берсерк')).toContain('search=%D0%91')
    expect(tmdbUrl('Дюна', 'k1')).toContain('api_key=k1')
    expect(wikiUrl('Дюна', 'ru')).toContain('ru.wikipedia.org')
    expect(wikiUrl('Дюна', 'en')).toContain('gsrlimit=6')
  })
})
