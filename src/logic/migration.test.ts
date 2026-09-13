import { describe, expect, it } from 'vitest'
import { applyShare, type ShareDoc } from '../../api/shareLogic'
import { applyAction, type TgDoc } from '../../api/tgLogic'
import { initialState, reducer } from '../state/reducer'
import { DOC_VERSION, type Doc, type Habit } from '../types'
import { defaultDoc, makeSector } from './defaults'
import { mergeDoc } from './merge'
import { normalize } from './normalize'
import { emptyStudy } from './normalizeModules'
import { defaultResetChoice, hasOldModules } from './reset'

/**
 * Переезд на редизайн сентября 2026 — то, что просили сохранить.
 *
 * Документ версии 13 (до модуля study) открывается новой версией, человек жмёт
 * «Начать заново» с выбором по умолчанию, а бот тем временем кладёт в облако
 * новую идею. «Смотреть», «Учёба», «Идеи», книги, напоминания об уроках Udemy,
 * обязательные траты, долги и дни рождения должны доехать нетронутыми.
 */

const NOW = Date.parse('2026-09-14T08:00:00.000Z')
const ISO = new Date(NOW).toISOString()
const at = (days: number) => new Date(NOW - days * 864e5).toISOString()
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

function habit(id: string, name: string, note = ''): Habit {
  return {
    id,
    type: 'do',
    name,
    color: '#34d399',
    done: ['2026-09-12', '2026-09-13'],
    record: 2,
    start: at(30),
    best: 0,
    slips: [],
    riskHour: null,
    logs: {},
    note,
    createdAt: at(30),
  }
}

/** Документ, каким он лежал в облаке до обновления: версия 13, модуля study ещё нет */
function cloudBefore(): Record<string, unknown> {
  const d: Doc = defaultDoc(NOW)
  d.sectors = [makeSector({ id: 's1', name: 'Доход', color: '#fbbf24', kind: 'number', current: 2, target: 10 }, NOW)]
  d.snapshots = { '2026-09-13': { d: at(1), sectors: [{ id: 's1', name: 'Доход', color: '#fbbf24', p: 20 }] } }
  d.acts = [{ id: 'act1', name: 'Учёба', color: '#22d3ee', cat: 'work', pinned: true }]
  d.entries = [{ id: 'e1', actId: 'act1', start: at(1), end: new Date(NOW - 864e5 + 3600e3).toISOString() }]
  d.archive = [{ id: 'a1', name: 'Прочитать 5 книг', color: '#fbbf24', kindLabel: 'Этапы', startedAt: at(120), completedAt: at(30), summary: '5 из 5' }]
  d.habits = [
    habit('h1', 'Спорт'),
    habit('h2', 'Урок Udemy', '[React — The Complete Guide](https://www.udemy.com/course/react-the-complete-guide/)'),
    habit('h3', 'Английский 30 минут'),
  ]
  d.reminders = [
    { id: 'r1', name: 'Урок Udemy: Next.js', intervalDays: 2, lastDone: at(1), createdAt: at(40) },
    { id: 'r2', name: 'Обновить резюме', intervalDays: 30, lastDone: null, createdAt: at(40) },
  ]
  d.fin = {
    ...d.fin,
    goal: 5_000_000,
    got: 1_200_000,
    monthKey: '2026-09',
    hist: { '2026-08': true },
    onHand: 800_000,
    cushion: 300_000,
    nextIncome: '2026-10-01',
    mandatory: [
      { id: 'm1', name: 'Интернет', amount: 150_000, currency: 'UZS', day: 5 },
      { id: 'm2', name: 'Подписка Claude', amount: 20, currency: 'USD', day: 12 },
    ],
    oneTime: [
      { id: 'o1', name: 'Долг Алишеру', amount: 100, currency: 'USD', date: '' },
      { id: 'o2', name: 'Д/Р мамы', amount: 500_000, currency: 'UZS', date: '2026-11-10' },
    ],
  }
  d.lib = {
    ...d.lib,
    books: [
      {
        id: 'b1',
        title: 'Чистый код',
        author: 'Роберт Мартин',
        color: '#fbbf24',
        pageCur: 120,
        pageTotal: 464,
        audioCur: 0,
        audioTotal: 0,
        audioLink: '',
        excerpt: 'Глава 3',
        targetDate: '2026-10-01',
        notes: [{ d: at(2), text: 'функция делает одно дело' }],
        startedAt: at(20),
        updatedAt: at(2),
      },
    ],
    courses: [
      {
        id: 'c1',
        title: 'React — The Complete Guide',
        platform: 'Udemy',
        color: '#a78bfa',
        pos: 'лекция 142',
        minute: 7,
        sections: [
          { id: 'cs1', text: 'Хуки', done: true },
          { id: 'cs2', text: 'Next.js', done: false },
        ],
        notes: [],
        startedAt: at(40),
      },
    ],
    videos: [
      {
        id: 'v1',
        url: 'https://youtu.be/W1SfFSxlhI8',
        title: 'Event loop',
        channel: 'Канал',
        thumbnail: 'https://img.youtube.com/vi/W1SfFSxlhI8/hqdefault.jpg',
        color: '#22d3ee',
        note: 'посмотреть до среды',
        addedAt: at(3),
      },
    ],
    shows: [
      { id: 'sh1', title: 'Во все тяжкие', kind: 'series', color: '#f472b6', season: 2, episode: 5, minute: 31, link: 'https://example.com/bb', rating: 9.5, priority: 10, startedAt: at(10), updatedAt: at(1) },
      { id: 'sh2', title: 'Интерстеллар', kind: 'film', color: '#60a5fa', season: 0, episode: 0, minute: 0, link: '', rating: 8.7, priority: 0, finishedAt: at(5), quote: 'Мы найдём путь', startedAt: at(6), updatedAt: at(5) },
      { id: 'sh3', title: 'Вечерний стендап', kind: 'Стендапы', color: '#fb923c', season: 0, episode: 0, minute: 0, link: '', rating: 0, priority: 3, dropped: true, startedAt: at(8), updatedAt: at(8) },
    ],
    done: [{ id: 'd1', kind: 'book', title: 'Атомные привычки', byline: 'Джеймс Клир', color: '#34d399', startedAt: at(90), finishedAt: at(60), quote: '' }],
    // так список сохраняла и прежняя версия: занятые записями категории — первыми
    showKinds: ['film', 'series', 'Стендапы', 'dorama', 'anime', 'cartoon', 'documentary'],
  }
  d.ideas = [
    {
      id: 'i1',
      title: 'MagDeck',
      category: 'Ардуино',
      text: 'Док-станция с энкодером',
      links: [{ id: 'il1', url: 'https://electron.uz/', label: 'electron.uz' }],
      images: [],
      checklist: [
        { id: 'ic1', text: 'ESP32-S3 N16R8', done: true },
        { id: 'ic2', text: 'Энкодер с RC-фильтром — 12 000', done: false },
      ],
      done: false,
      pinned: true,
      createdAt: at(15),
    },
    { id: 'i2', title: 'Плов по-ташкентски', category: 'Кулинария', text: '', links: [], images: [], checklist: [], done: true, createdAt: at(50) },
  ]
  const raw = clone(d) as unknown as Record<string, unknown>
  raw.v = 13
  delete raw.study
  return raw
}

const BOT_IDEA = { kind: 'idea' as const, title: 'Стенд для MagDeck', text: 'из группы', links: [], category: 'Ардуино' }

describe('переезд на новую версию: сохранённые данные на месте', () => {
  it('версия 13 открывается без потерь, модуль study появляется пустым', () => {
    const raw = cloudBefore()
    const doc = normalize(clone(raw), NOW)
    expect(doc.v).toBe(DOC_VERSION)
    expect(doc.study).toEqual(emptyStudy())
    expect(Object.keys(doc).sort()).toEqual([...Object.keys(raw), 'study'].sort())
    for (const key of Object.keys(raw)) {
      if (key !== 'v') expect(doc[key as keyof Doc], key).toEqual(raw[key])
    }
  })

  it('«Начать заново» по умолчанию: сброшены только колесо, лишние привычки и планка дохода', () => {
    const doc = normalize(cloudBefore(), NOW)
    expect(hasOldModules(doc)).toBe(true)
    const choice = defaultResetChoice(doc)
    // урок Udemy и английский по умолчанию остаются
    expect(choice).toEqual({ wheel: true, finance: true, habitsKeep: ['h2', 'h3'] })

    const after = reducer(initialState(doc), { type: 'resetModules', ...choice, now: NOW }).doc
    expect(after.sectors).toEqual([])
    expect(after.habits).toEqual([doc.habits[1], doc.habits[2]])
    expect([after.fin.goal, after.fin.got, after.fin.onHand, after.fin.cushion]).toEqual([0, 0, 0, 0])

    for (const key of ['lib', 'ideas', 'reminders', 'acts', 'entries', 'archive', 'study', 'currency', 'rates'] as const) {
      expect(after[key], key).toEqual(doc[key])
    }
    expect(after.fin.mandatory).toEqual(doc.fin.mandatory)
    expect(after.fin.oneTime).toEqual(doc.fin.oneTime)
    expect(normalize(after, NOW)).toEqual(after)
  })

  it('бот и «Поделиться» дописывают в облачный документ, не задевая study и сохранённое', () => {
    const doc = normalize(cloudBefore(), NOW)
    doc.study = {
      roadmap: { 'js-closures': ISO },
      english: { '2026-09-14': { grammar: true, speak: false, input: true, note: 'юнит 12' } },
      levels: [{ id: 'lv1', d: '2026-09-13', test: 'EF SET', result: 'A2' }],
      startedAt: '2026-09-13',
    }
    const stored = clone(doc)
    expect(applyAction(stored as unknown as TgDoc, BOT_IDEA, { id: 'tg1', nowIso: ISO }).changed).toBe(true)
    applyShare(stored as unknown as ShareDoc, { kind: 'video' }, { url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Доклад', note: '' }, { id: 'sh9', nowIso: ISO })

    const back = normalize(stored, NOW)
    expect(back.study).toEqual(doc.study)
    expect(back.ideas.map((i) => i.id).sort()).toEqual(['i1', 'i2', 'itg1'])
    expect(back.lib.videos).toHaveLength(2)
    for (const key of ['books', 'courses', 'shows', 'done', 'showKinds'] as const) {
      expect(back.lib[key], key).toEqual(doc.lib[key])
    }
    expect(back.fin).toEqual(doc.fin)
    expect(back.reminders).toEqual(doc.reminders)
  })

  it('сброс на одном устройстве и идея из бота в облаке сливаются без потерь', () => {
    const base = normalize(cloudBefore(), NOW)
    const local = reducer(initialState(base), { type: 'resetModules', ...defaultResetChoice(base), now: NOW }).doc
    const cloudRaw = clone(base)
    applyAction(cloudRaw as unknown as TgDoc, BOT_IDEA, { id: 'tg1', nowIso: ISO })
    const m = mergeDoc(base, local, normalize(cloudRaw, NOW), NOW)

    expect(m.sectors).toEqual([])
    expect(m.habits.map((h) => h.id)).toEqual(['h2', 'h3'])
    expect(m.ideas.map((i) => i.id).sort()).toEqual(['i1', 'i2', 'itg1'])
    expect(m.lib).toEqual(base.lib)
    expect(m.reminders).toEqual(base.reminders)
    expect(m.fin.mandatory).toEqual(base.fin.mandatory)
    expect(m.fin.oneTime).toEqual(base.fin.oneTime)
    expect(m.fin.goal).toBe(0)
  })
})
