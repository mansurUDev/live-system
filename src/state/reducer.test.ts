import { describe, expect, it } from 'vitest'
import { initialState, reducer, type Action, type AppState } from './reducer'
import { A } from './actions'
import { defaultDoc, makeSector } from '../logic/defaults'
import { normalize } from '../logic/normalize'
import { runningEntry } from '../logic/segs'
import { localDateKey } from '../logic/time'
import { pct } from '../logic/pct'
import { MAX_BOOKS } from '../constants'
import type { Book, Doc, Idea, Sector, Show, Video } from '../types'

const NOW = new Date('2026-03-15T12:00:00').getTime()

function stateWith(patch: Partial<Doc>): AppState {
  return initialState({ ...defaultDoc(NOW), ...patch })
}

function run(state: AppState, ...actions: Action[]): AppState {
  return actions.reduce(reducer, state)
}

function goalAt(current: number, target: number): Sector {
  return makeSector(
    { id: 'g', name: 'Цель', color: '#fbbf24', kind: 'number', current, target },
    NOW,
  )
}

function video(patch: Partial<Video> = {}): Video {
  return {
    id: 'v1',
    url: 'https://youtu.be/W1SfFSxlhI8',
    title: 'Видео',
    channel: 'Канал',
    thumbnail: 'https://img.youtube.com/vi/W1SfFSxlhI8/hqdefault.jpg',
    color: '#22d3ee',
    note: '',
    addedAt: new Date(NOW).toISOString(),
    ...patch,
  }
}

function show(patch: Partial<Show> = {}): Show {
  return {
    id: 'sh1',
    title: 'Сериал',
    kind: 'series',
    color: '#a78bfa',
    season: 1,
    episode: 3,
    minute: 12,
    link: '',
    rating: 0,
    priority: 0,
    startedAt: new Date(NOW).toISOString(),
    updatedAt: new Date(NOW).toISOString(),
    ...patch,
  }
}

function idea(patch: Partial<Idea> = {}): Idea {
  return {
    id: 'i1',
    title: 'Робот на Ардуино',
    category: 'Ардуино',
    text: '',
    links: [],
    images: [],
    checklist: [],
    done: false,
    createdAt: new Date(NOW).toISOString(),
    ...patch,
  }
}

describe('трекер', () => {
  it('закрывает предыдущую запись и начинает новую', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    s = run(s, { type: 'pressAct', actId: 'a4', entryId: 'e2', now: NOW + 900_000 })

    expect(s.doc.entries).toHaveLength(2)
    expect(s.doc.entries[0]!.end).toBe(new Date(NOW + 900_000).toISOString())
    expect(runningEntry(s.doc.entries)?.id).toBe('e2')
  })

  it('повторное нажатие той же активности ничего не меняет', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    const before = s.doc.entries
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e2', now: NOW + 60_000 })
    expect(s.doc.entries).toBe(before)
  })

  it('закрывает сразу все зависшие записи', () => {
    const s = run(
      stateWith({
        entries: [
          { id: 'x1', actId: 'a1', start: new Date(NOW - 7200_000).toISOString(), end: null },
          { id: 'x2', actId: 'a2', start: new Date(NOW - 3600_000).toISOString(), end: null },
        ],
      }),
      { type: 'pressAct', actId: 'a4', entryId: 'e3', now: NOW },
    )
    expect(s.doc.entries.filter((e) => !e.end)).toHaveLength(1)
    expect(runningEntry(s.doc.entries)?.id).toBe('e3')
  })

  it('стоп закрывает запись, а без идущей ничего не делает', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    s = run(s, { type: 'stopTrack', now: NOW + 60_000 })
    expect(runningEntry(s.doc.entries)).toBeNull()

    const before = s.doc
    s = run(s, { type: 'stopTrack', now: NOW + 120_000 })
    expect(s.doc.entries).toBe(before.entries)
  })

  it('переведённые назад часы не дают отрицательной длительности', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    s = run(s, { type: 'stopTrack', now: NOW - 3600_000 })
    const e = s.doc.entries[0]!
    expect(new Date(e.end!).getTime()).toBe(new Date(e.start).getTime())
  })

  it('удаление кнопки закрывает её запись, но записи сохраняет', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    s = run(s, { type: 'deleteAct', id: 'a1', now: NOW + 60_000 })

    expect(s.doc.acts.some((a) => a.id === 'a1')).toBe(false)
    expect(s.doc.entries).toHaveLength(1)
    expect(runningEntry(s.doc.entries)).toBeNull()
  })

  it('сохранённая запись встаёт в порядке по времени начала', () => {
    const s = run(
      stateWith({
        entries: [{ id: 'late', actId: 'a1', start: new Date(NOW).toISOString(), end: new Date(NOW + 1000).toISOString() }],
      }),
      {
        type: 'saveEntry',
        entry: {
          id: 'early',
          actId: 'a2',
          start: new Date(NOW - 7200_000).toISOString(),
          end: new Date(NOW - 3600_000).toISOString(),
        },
        now: NOW,
      },
    )
    expect(s.doc.entries.map((e) => e.id)).toEqual(['early', 'late'])
  })

  it('цепочка: переход pressAct кладёт записи встык, без дыр и пересечений', () => {
    let s = stateWith({ entries: [] })
    s = run(s, { type: 'pressAct', actId: 'a1', entryId: 'e1', now: NOW })
    s = run(s, { type: 'pressAct', actId: 'a4', entryId: 'e2', now: NOW + 2700_000 }) // «дальше →» — тап по чипу

    expect(s.doc.entries).toHaveLength(2)
    expect(s.doc.entries[0]!.end).toBe(s.doc.entries[1]!.start) // граница общая — ни дыры, ни пересечения
    expect(runningEntry(s.doc.entries)?.id).toBe('e2')
  })

  it('deleteAct вычищает nextId у ссылавшихся кнопок, нетронутые не меняются', () => {
    const acts = [
      { id: 'a1', name: 'A1', color: '#111', cat: 'byt' as const, nextId: 'a2' },
      { id: 'a2', name: 'A2', color: '#222', cat: 'byt' as const },
      { id: 'a3', name: 'A3', color: '#333', cat: 'byt' as const, nextId: 'a2' },
      { id: 'a4', name: 'A4', color: '#444', cat: 'byt' as const, nextId: 'a3' },
    ]
    const before = stateWith({ acts })
    const s = run(before, { type: 'deleteAct', id: 'a2', now: NOW })

    expect('nextId' in s.doc.acts.find((a) => a.id === 'a1')!).toBe(false)
    expect('nextId' in s.doc.acts.find((a) => a.id === 'a3')!).toBe(false)
    const a4 = s.doc.acts.find((a) => a.id === 'a4')!
    expect(a4.nextId).toBe('a3')
    expect(a4).toBe(before.doc.acts.find((a) => a.id === 'a4')) // не ссылалась на удалённую — та же ссылка
  })
})

describe('горячий ряд', () => {
  function eightPinned(): Doc['acts'] {
    return Array.from({ length: 8 }, (_, i) => ({
      id: 'p' + i,
      name: 'P' + i,
      color: '#fff',
      cat: 'byt' as const,
      pinned: true,
    }))
  }

  it('toggleActPin закрепляет незакреплённую', () => {
    const s = run(stateWith({ acts: [{ id: 'a1', name: 'A1', color: '#fff', cat: 'byt' }] }), {
      type: 'toggleActPin',
      id: 'a1',
      now: NOW,
    })
    expect(s.doc.acts.find((a) => a.id === 'a1')!.pinned).toBe(true)
  })

  it('повторный toggle удаляет ключ pinned совсем, а не ставит false', () => {
    let s = stateWith({ acts: [{ id: 'a1', name: 'A1', color: '#fff', cat: 'byt' }] })
    s = run(s, { type: 'toggleActPin', id: 'a1', now: NOW })
    s = run(s, { type: 'toggleActPin', id: 'a1', now: NOW })
    const act = s.doc.acts.find((a) => a.id === 'a1')!
    expect('pinned' in act).toBe(false)
  })

  it('девятую не берёт — редьюсер не меняет doc, закреплённых всё ещё 8', () => {
    const before = stateWith({ acts: [...eightPinned(), { id: 'x', name: 'X', color: '#fff', cat: 'byt' }] })
    const s = run(before, { type: 'toggleActPin', id: 'x', now: NOW })
    expect(s.doc.acts).toBe(before.doc.acts)
    expect(s.doc.acts.filter((a) => a.pinned)).toHaveLength(8)
  })

  it('открепление освобождает место для другой кнопки', () => {
    let s = stateWith({ acts: [...eightPinned(), { id: 'x', name: 'X', color: '#fff', cat: 'byt' }] })
    s = run(s, { type: 'toggleActPin', id: 'p0', now: NOW }) // открепить
    s = run(s, { type: 'toggleActPin', id: 'x', now: NOW }) // закрепить взамен
    expect(s.doc.acts.filter((a) => a.pinned)).toHaveLength(8)
    expect(s.doc.acts.find((a) => a.id === 'p0')!.pinned).toBeUndefined()
    expect(s.doc.acts.find((a) => a.id === 'x')!.pinned).toBe(true)
  })

  it('неизвестный id ничего не ломает', () => {
    const before = stateWith({ acts: [{ id: 'a1', name: 'A1', color: '#fff', cat: 'byt' }] })
    const s = run(before, { type: 'toggleActPin', id: 'ghost', now: NOW })
    expect(s.doc.acts).toBe(before.doc.acts)
  })

  it('deleteAct закреплённой освобождает слот в горячем ряду', () => {
    let s = stateWith({ acts: eightPinned() })
    s = run(s, { type: 'deleteAct', id: 'p0', now: NOW })
    expect(s.doc.acts.filter((a) => a.pinned)).toHaveLength(7)

    s = run(s, { type: 'saveAct', act: { id: 'new', name: 'Новая', color: '#fff', cat: 'byt' }, now: NOW })
    s = run(s, { type: 'toggleActPin', id: 'new', now: NOW })
    expect(s.doc.acts.filter((a) => a.pinned)).toHaveLength(8)
    expect(s.doc.acts.find((a) => a.id === 'new')!.pinned).toBe(true)
  })
})

describe('moveAct', () => {
  const acts: Doc['acts'] = [
    { id: 'w1', name: 'W1', color: '#111', cat: 'work' },
    { id: 'w2', name: 'W2', color: '#222', cat: 'work' },
    { id: 'h1', name: 'H1', color: '#444', cat: 'health' },
  ]

  it('применяет результат moveActTo — перенос из полосы в горячий ряд', () => {
    const s = run(stateWith({ acts }), { type: 'moveAct', id: 'w1', target: { kind: 'hot' }, index: 0, now: NOW })
    expect(s.doc.acts.find((a) => a.id === 'w1')!.pinned).toBe(true)
  })

  it('отказ при переполнении — doc.acts прежний по ссылке', () => {
    const eightPinned: Doc['acts'] = Array.from({ length: 8 }, (_, i) => ({
      id: 'p' + i,
      name: 'P' + i,
      color: '#fff',
      cat: 'byt' as const,
      pinned: true,
    }))
    const before = stateWith({ acts: [...eightPinned, { id: 'x', name: 'X', color: '#fff', cat: 'byt' }] })
    const s = run(before, { type: 'moveAct', id: 'x', target: { kind: 'hot' }, index: 0, now: NOW })
    expect(s.doc.acts).toBe(before.doc.acts)
    expect(s.doc.acts.filter((a) => a.pinned)).toHaveLength(8)
  })

  it('неизвестный id — no-op', () => {
    const before = stateWith({ acts })
    const s = run(before, {
      type: 'moveAct',
      id: 'ghost',
      target: { kind: 'band', cat: 'health' },
      index: 0,
      now: NOW,
    })
    expect(s.doc.acts).toBe(before.doc.acts)
  })

  it('перенос на то же место — doc.acts прежний по ссылке', () => {
    const before = stateWith({ acts })
    // w2 уже единственный после w1 в полосе work — index 0 среди остальных членов (w1) не двигает её
    const s = run(before, { type: 'moveAct', id: 'w2', target: { kind: 'band', cat: 'work' }, index: 1, now: NOW })
    expect(s.doc.acts).toBe(before.doc.acts)
  })
})

describe('поздравление', () => {
  it('срабатывает на переходе цели через 100% и только один раз', () => {
    let s = stateWith({ sectors: [goalAt(90, 100)] })

    s = run(s, { type: 'addAmount', id: 'g', delta: 10, now: NOW })
    expect(s.celebratingId).toBe('g')
    expect(s.doc.sectors[0]!.celebrated).toBe(true)

    s = run(s, { type: 'dismissCelebration' })
    s = run(s, { type: 'addAmount', id: 'g', delta: 10, now: NOW + 1000 })
    expect(s.celebratingId).toBeNull()
  })

  it('сбрасывает отметку, если цель опустилась ниже 100%', () => {
    let s = stateWith({ sectors: [goalAt(90, 100)] })
    s = run(s, { type: 'addAmount', id: 'g', delta: 10, now: NOW })
    s = run(s, { type: 'dismissCelebration' })
    s = run(s, { type: 'addAmount', id: 'g', delta: -50, now: NOW + 1000 })

    expect(s.doc.sectors[0]!.celebrated).toBe(false)
    expect(pct(s.doc.sectors[0]!)).toBeLessThan(100)
  })

  it('не срабатывает для сферы с оценкой 10', () => {
    let s = stateWith({
      sectors: [makeSector({ id: 'sp', name: 'Сфера', color: '#34d399', kind: 'sphere', value: 9 }, NOW)],
    })
    s = run(s, { type: 'stepSphere', id: 'sp', delta: 1, now: NOW })
    expect(pct(s.doc.sectors[0]!)).toBe(100)
    expect(s.celebratingId).toBeNull()
  })

  it('не срабатывает при импорте уже выполненной цели', () => {
    const imported: Doc = { ...defaultDoc(NOW), sectors: [goalAt(100, 100)] }
    const s = run(stateWith({}), { type: 'replaceDoc', doc: imported, now: NOW })
    expect(s.celebratingId).toBeNull()
  })

  it('гаснет вместе с архивацией цели', () => {
    let s = stateWith({ sectors: [goalAt(90, 100)] })
    s = run(s, { type: 'addAmount', id: 'g', delta: 10, now: NOW })
    s = run(s, { type: 'archiveSector', id: 'g', archiveId: 'ar1', now: NOW + 1000 })

    expect(s.celebratingId).toBeNull()
    expect(s.doc.sectors).toHaveLength(0)
    expect(s.doc.archive[0]!.name).toBe('Цель')
    expect(s.doc.archive[0]!.kindLabel).toBe('накопление')
  })
})

describe('история сектора', () => {
  it('пишет запись при шаге оценки и при добавлении суммы', () => {
    let s = stateWith({ sectors: [goalAt(0, 1000)] })
    s = run(s, { type: 'addAmount', id: 'g', delta: 50, now: NOW })

    const h = s.doc.sectors[0]!.history[0]!
    expect(h.label).toBe('+50 → 50')
    expect(h.v).toBe(50)
  })

  it('живое перетаскивание ползунка не засоряет историю', () => {
    let s = stateWith({
      sectors: [makeSector({ id: 'sp', name: 'Сфера', color: '#34d399', kind: 'sphere', value: 5 }, NOW)],
    })
    const before = s.doc.sectors[0]!.history.length

    s = run(s, { type: 'setSphere', id: 'sp', value: 6, now: NOW })
    s = run(s, { type: 'setSphere', id: 'sp', value: 8, now: NOW })
    expect(s.doc.sectors[0]!.history).toHaveLength(before)

    s = run(s, { type: 'commitSphere', id: 'sp', now: NOW })
    expect(s.doc.sectors[0]!.history).toHaveLength(before + 1)
    expect(s.doc.sectors[0]!.history[0]!.label).toBe('оценка 8/10')
  })

  it('addAmount на денежной цели форматирует лейбл через money()', () => {
    const money5 = makeSector(
      { id: 'm', name: 'Накопить', color: '#fbbf24', kind: 'number', current: 0, target: 1000, unit: 'USD', isMoney: true },
      NOW,
    )
    let s = stateWith({ sectors: [money5] })
    s = run(s, { type: 'addAmount', id: 'm', delta: 50, now: NOW })
    expect(s.doc.sectors[0]!.history[0]!.label).toBe('+$50 → $50')
  })

  it('deleteHistoryEntry убирает запись по id, не трогая current', () => {
    let s = stateWith({ sectors: [goalAt(0, 1000)] })
    s = run(s, { type: 'addAmount', id: 'g', delta: 50, now: NOW })
    s = run(s, { type: 'addAmount', id: 'g', delta: 20, now: NOW + 1000 })
    expect(s.doc.sectors[0]!.history).toHaveLength(3)
    const victimId = s.doc.sectors[0]!.history[0]!.id

    s = run(s, { type: 'deleteHistoryEntry', id: 'g', historyId: victimId, now: NOW })
    expect(s.doc.sectors[0]!.history).toHaveLength(2)
    expect(s.doc.sectors[0]!.history.some((h) => h.id === victimId)).toBe(false)
    expect(s.doc.sectors[0]!.current).toBe(70)
  })

  it('deleteHistoryEntry с несуществующим id — no-op', () => {
    let s = stateWith({ sectors: [goalAt(0, 1000)] })
    s = run(s, { type: 'addAmount', id: 'g', delta: 50, now: NOW })
    const before = s.doc.sectors[0]!.history
    s = run(s, { type: 'deleteHistoryEntry', id: 'g', historyId: 'нет-такого', now: NOW })
    expect(s.doc.sectors[0]!.history).toEqual(before)
  })

  it('setQuickAmounts заменяет список сумм, не трогая остальной сектор', () => {
    let s = stateWith({ sectors: [goalAt(0, 1000)] })
    s = run(s, { type: 'setQuickAmounts', id: 'g', amounts: [5, 25, 100], now: NOW })
    expect(s.doc.sectors[0]!.quickAmounts).toEqual([5, 25, 100])
    expect(s.doc.sectors[0]!.current).toBe(0)
    expect(s.doc.sectors[0]!.target).toBe(1000)
  })
})

describe('patchDoc', () => {
  it('меняет только currency/rates, остальной документ не трогает', () => {
    const s = stateWith({})
    const before = s.doc
    const next = run(s, {
      type: 'patchDoc',
      patch: { currency: 'USD', rates: { ...before.rates, USD: 12500 } },
      now: NOW,
    })
    expect(next.doc.currency).toBe('USD')
    expect(next.doc.rates.USD).toBe(12500)
    expect(next.doc.sectors).toBe(before.sectors)
    expect(next.doc.fin).toBe(before.fin)
  })
})

describe('напоминания', () => {
  const reminder = {
    id: 'rm1',
    name: 'Обновить LinkedIn',
    intervalDays: 30,
    lastDone: null,
    createdAt: new Date(NOW).toISOString(),
  }

  it('saveReminder добавляет новое и обновляет существующее по id', () => {
    let s = stateWith({ reminders: [] })
    s = run(s, { type: 'saveReminder', reminder, now: NOW })
    expect(s.doc.reminders).toHaveLength(1)

    s = run(s, { type: 'saveReminder', reminder: { ...reminder, intervalDays: 90 }, now: NOW })
    expect(s.doc.reminders).toHaveLength(1)
    expect(s.doc.reminders[0]!.intervalDays).toBe(90)
  })

  it('deleteReminder убирает по id', () => {
    let s = stateWith({ reminders: [reminder] })
    s = run(s, { type: 'deleteReminder', id: reminder.id, now: NOW })
    expect(s.doc.reminders).toHaveLength(0)
  })

  it('markReminderDone фиксирует lastDone только у нужного напоминания', () => {
    const other = { ...reminder, id: 'rm2', name: 'Обновить Upwork' }
    let s = stateWith({ reminders: [reminder, other] })
    s = run(s, { type: 'markReminderDone', id: reminder.id, now: NOW })
    expect(s.doc.reminders.find((r) => r.id === reminder.id)!.lastDone).toBe(new Date(NOW).toISOString())
    expect(s.doc.reminders.find((r) => r.id === other.id)!.lastDone).toBeNull()
  })
})

describe('видео', () => {
  const lib = (videos: Video[]) => ({ ...defaultDoc(NOW).lib, videos })

  it('saveVideo добавляет новое и обновляет существующее по id', () => {
    let s = stateWith({ lib: lib([]) })
    s = run(s, { type: 'saveVideo', video: video(), now: NOW })
    expect(s.doc.lib.videos).toHaveLength(1)

    s = run(s, { type: 'saveVideo', video: video({ note: 'правка' }), now: NOW })
    expect(s.doc.lib.videos).toHaveLength(1)
    expect(s.doc.lib.videos[0]!.note).toBe('правка')
  })

  it('finishLibItem(video) переезжает в lib.done с byline = channel', () => {
    let s = stateWith({ lib: lib([video()]) })
    s = run(s, { type: 'finishLibItem', kind: 'video', id: 'v1', doneId: 'ld1', quote: 'огонь', now: NOW })
    expect(s.doc.lib.videos).toHaveLength(0)
    expect(s.doc.lib.done).toHaveLength(1)
    expect(s.doc.lib.done[0]!.kind).toBe('video')
    expect(s.doc.lib.done[0]!.byline).toBe('Канал')
    expect(s.doc.lib.done[0]!.quote).toBe('огонь')
  })

  it('deleteLibItem(video) убирает из очереди, не трогая книги/курсы', () => {
    const before = stateWith({ lib: lib([video(), video({ id: 'v2' })]) })
    const s = run(before, { type: 'deleteLibItem', kind: 'video', id: 'v1', now: NOW })
    expect(s.doc.lib.videos.map((v) => v.id)).toEqual(['v2'])
    expect(s.doc.lib.books).toBe(before.doc.lib.books)
    expect(s.doc.lib.courses).toBe(before.doc.lib.courses)
  })
})

describe('полка «Смотреть»', () => {
  const lib = (shows: Show[]) => ({ ...defaultDoc(NOW).lib, shows })

  it('saveShow добавляет новое и обновляет существующее по id', () => {
    let s = stateWith({ lib: lib([]) })
    s = run(s, { type: 'saveShow', show: show(), now: NOW })
    expect(s.doc.lib.shows).toHaveLength(1)

    s = run(s, { type: 'saveShow', show: show({ episode: 4 }), now: NOW })
    expect(s.doc.lib.shows).toHaveLength(1)
    expect(s.doc.lib.shows[0]!.episode).toBe(4)
  })

  it('saveShow штампует updatedAt текущим моментом — по нему список сортируется', () => {
    const later = NOW + 60_000
    let s = stateWith({ lib: lib([]) })
    s = run(s, { type: 'saveShow', show: show({ updatedAt: '2020-01-01T00:00:00.000Z' }), now: later })
    expect(s.doc.lib.shows[0]!.updatedAt).toBe(new Date(later).toISOString())
  })

  it('finishShow ставит finishedAt и updatedAt, снимает dropped, quote только непустая', () => {
    const later = NOW + 60_000
    let s = stateWith({ lib: lib([show({ dropped: true })]) })
    s = run(s, { type: 'finishShow', id: 'sh1', quote: 'Хорошо кончилось', now: later })
    const done = s.doc.lib.shows[0]!
    // запись осталась в списке — с рейтингом, ссылкой и категорией
    expect(s.doc.lib.shows).toHaveLength(1)
    expect(s.doc.lib.done).toHaveLength(0)
    expect(done.finishedAt).toBe(new Date(later).toISOString())
    expect(done.updatedAt).toBe(new Date(later).toISOString())
    expect(done.dropped).toBeUndefined()
    expect(done.quote).toBe('Хорошо кончилось')

    const noQuote = run(stateWith({ lib: lib([show()]) }), { type: 'finishShow', id: 'sh1', quote: '', now: later })
    expect('quote' in noQuote.doc.lib.shows[0]!).toBe(false)
  })

  it('unfinishShow убирает finishedAt и quote, штампует updatedAt', () => {
    const later = NOW + 60_000
    let s = stateWith({ lib: lib([show({ finishedAt: '2026-01-01T00:00:00.000Z', quote: 'Впечатление' })]) })
    s = run(s, { type: 'unfinishShow', id: 'sh1', now: later })
    const back = s.doc.lib.shows[0]!
    expect('finishedAt' in back).toBe(false)
    expect('quote' in back).toBe(false)
    expect(back.updatedAt).toBe(new Date(later).toISOString())
  })

  it('saveShow из карточки не теряет finishedAt', () => {
    const later = NOW + 60_000
    const finished = show({ finishedAt: '2026-01-01T00:00:00.000Z', rating: 8.4 })
    let s = stateWith({ lib: lib([finished]) })
    s = run(s, { type: 'saveShow', show: { ...finished, rating: 9 }, now: later })
    expect(s.doc.lib.shows[0]!.finishedAt).toBe('2026-01-01T00:00:00.000Z')
    expect(s.doc.lib.shows[0]!.rating).toBe(9)
  })

  it('deleteLibItem(show) убирает из очереди, не трогая видео', () => {
    const before = stateWith({ lib: { ...lib([show(), show({ id: 'sh2' })]), videos: [video()] } })
    const s = run(before, { type: 'deleteLibItem', kind: 'show', id: 'sh1', now: NOW })
    expect(s.doc.lib.shows.map((x) => x.id)).toEqual(['sh2'])
    expect(s.doc.lib.videos).toBe(before.doc.lib.videos)
  })
})

describe('книги — свежее сверху и ручной порядок', () => {
  const book = (over: Partial<Book> = {}): Book => ({
    id: 'b1',
    title: 'Атомные привычки',
    author: 'Джеймс Клир',
    color: '#22d3ee',
    pageCur: 0,
    pageTotal: 300,
    audioCur: 0,
    audioTotal: 0,
    audioLink: '',
    excerpt: '',
    targetDate: '',
    notes: [],
    startedAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    ...over,
  })
  const withBooks = (books: Book[]) => stateWith({ lib: { ...defaultDoc(NOW).lib, books } })

  it('saveBook штампует updatedAt и поднимает книгу наверх', () => {
    const later = NOW + 60_000
    const b1 = book()
    const b2 = book({ id: 'b2', title: 'Выгорание' })
    let s = withBooks([b1, b2])
    s = run(s, { type: 'saveBook', book: { ...b2, pageCur: 40 }, now: later })
    expect(s.doc.lib.books.map((b) => b.id)).toEqual(['b2', 'b1'])
    expect(s.doc.lib.books[0]!.updatedAt).toBe(new Date(later).toISOString())
    // соседнюю книгу правка не трогает
    expect(s.doc.lib.books[1]!.updatedAt).toBe(b1.updatedAt)
  })

  it('новая книга встаёт первой; при переполнении не добавляется', () => {
    let s = withBooks([book()])
    s = run(s, { type: 'saveBook', book: book({ id: 'b2', title: 'Новая' }), now: NOW })
    expect(s.doc.lib.books.map((b) => b.id)).toEqual(['b2', 'b1'])

    const full = withBooks(Array.from({ length: MAX_BOOKS }, (_, i) => book({ id: 'b' + i })))
    const after = run(full, { type: 'saveBook', book: book({ id: 'over' }), now: NOW })
    expect(after.doc.lib.books).toHaveLength(MAX_BOOKS)
    expect(after.doc.lib.books.some((b) => b.id === 'over')).toBe(false)
  })

  it('addNote поднимает книгу наверх, курс остаётся на месте', () => {
    const later = NOW + 60_000
    let s = withBooks([book(), book({ id: 'b2' })])
    s = run(s, { type: 'addNote', kind: 'book', id: 'b2', note: { d: new Date(later).toISOString(), text: 'мысль' }, now: later })
    expect(s.doc.lib.books.map((b) => b.id)).toEqual(['b2', 'b1'])
    expect(s.doc.lib.books[0]!.notes[0]!.text).toBe('мысль')
    expect(s.doc.lib.books[0]!.updatedAt).toBe(new Date(later).toISOString())
  })

  it('moveBook переставляет по индексу', () => {
    const s = run(withBooks([book(), book({ id: 'b2' }), book({ id: 'b3' })]), {
      type: 'moveBook',
      id: 'b3',
      index: 0,
      now: NOW,
    })
    expect(s.doc.lib.books.map((b) => b.id)).toEqual(['b3', 'b1', 'b2'])
  })

  it('«Отменить» возвращает книгу на прежнее место, а с полки — наверх', () => {
    const b2 = book({ id: 'b2' })
    const restored = run(withBooks([book(), book({ id: 'b3' })]), {
      type: 'restore',
      target: 'books',
      item: b2,
      index: 1,
      now: NOW,
    })
    expect(restored.doc.lib.books.map((b) => b.id)).toEqual(['b1', 'b2', 'b3'])

    const back = run(withBooks([book()]), {
      type: 'returnDone',
      doneId: 'ld1',
      target: 'books',
      item: b2,
      now: NOW,
    })
    expect(back.doc.lib.books.map((b) => b.id)).toEqual(['b2', 'b1'])
  })
})

describe('идеи', () => {
  it('saveIdea добавляет новую и обновляет существующую по id', () => {
    let s = stateWith({ ideas: [] })
    s = run(s, { type: 'saveIdea', idea: idea(), now: NOW })
    expect(s.doc.ideas).toHaveLength(1)

    s = run(s, { type: 'saveIdea', idea: idea({ done: true }), now: NOW })
    expect(s.doc.ideas).toHaveLength(1)
    expect(s.doc.ideas[0]!.done).toBe(true)
  })

  it('deleteIdea убирает по id', () => {
    const before = stateWith({ ideas: [idea(), idea({ id: 'i2' })] })
    const s = run(before, { type: 'deleteIdea', id: 'i1', now: NOW })
    expect(s.doc.ideas.map((x) => x.id)).toEqual(['i2'])
  })
})

describe('категории идей — переименовать, слить, удалить', () => {
  const three = () =>
    stateWith({
      ideas: [
        idea({ id: 'i1', category: 'Ардуино' }),
        idea({ id: 'i2', category: 'Покупки' }),
        idea({ id: 'i3', category: 'Ардуино' }),
        idea({ id: 'i4', category: 'Разное' }),
      ],
    })
  const cats = (s: AppState) => s.doc.ideas.map((i) => i.category)

  it('новое название получают все идеи категории, остальные не тронуты', () => {
    const s = run(three(), A.remapIdeaCategories({ Ардуино: 'Электроника' }))
    expect(cats(s)).toEqual(['Электроника', 'Покупки', 'Электроника', 'Разное'])
  })

  it('совпавшее название — слияние', () => {
    const s = run(three(), A.remapIdeaCategories({ Покупки: 'Ардуино' }))
    expect(cats(s)).toEqual(['Ардуино', 'Ардуино', 'Ардуино', 'Разное'])
  })

  it('обмен названиями применяется разом, а не сливает обе категории в одну', () => {
    const s = run(three(), A.remapIdeaCategories({ Ардуино: 'Покупки', Покупки: 'Ардуино' }))
    expect(cats(s)).toEqual(['Покупки', 'Ардуино', 'Покупки', 'Разное'])
  })

  it('пустое название — идеи уезжают в запасную категорию', () => {
    const s = run(three(), A.remapIdeaCategories({ Покупки: '  ' }))
    expect(cats(s)).toEqual(['Ардуино', 'Разное', 'Ардуино', 'Разное'])
  })

  it('длинное название режется по пределу, как в форме идеи', () => {
    const s = run(three(), A.remapIdeaCategories({ Покупки: 'x'.repeat(60) }))
    expect(s.doc.ideas[1]!.category).toHaveLength(24)
  })

  it('нечего менять — документ тот же объект, в облако ничего не уезжает', () => {
    const before = three()
    expect(run(before, A.remapIdeaCategories({ Кулинария: 'Еда' })).doc.ideas).toBe(before.doc.ideas)
    expect(run(before, A.remapIdeaCategories({ Ардуино: 'Ардуино' })).doc.ideas).toBe(before.doc.ideas)
  })

  it('остальные поля идеи и порядок списка сохраняются, результат валиден', () => {
    const start = stateWith({
      ideas: [idea({ id: 'i1', category: 'Ардуино', pinned: true, text: 'заметка', done: true }), idea({ id: 'i2', category: 'Разное' })],
    })
    const s = run(start, A.remapIdeaCategories({ Ардуино: 'Электроника' }))
    expect(s.doc.ideas[0]).toEqual({ ...start.doc.ideas[0]!, category: 'Электроника' })
    expect(s.doc.ideas.map((i) => i.id)).toEqual(['i1', 'i2'])
    expect(normalize(s.doc, NOW).ideas).toEqual(s.doc.ideas)
  })
})

describe('снимок дня', () => {
  it('обновляется после любого действия', () => {
    const s = run(stateWith({ sectors: [goalAt(0, 100)] }), {
      type: 'addAmount',
      id: 'g',
      delta: 40,
      now: NOW,
    })
    const snap = s.doc.snapshots[localDateKey(NOW)]!
    expect(snap.sectors[0]!.p).toBe(40)
    expect(Object.keys(s.doc.snapshots)).toHaveLength(1)
  })
})

describe('оплата запланированного расхода', () => {
  const withExpense = (patch: Partial<Doc['fin']['oneTime'][number]> = {}) =>
    initialState({
      ...defaultDoc(NOW),
      currency: 'UZS',
      rates: { UZS: 1, USD: 12500, EUR: 1, RUB: 1 },
      fin: {
        ...defaultDoc(NOW).fin,
        onHand: 5_000_000,
        oneTime: [{ id: 'o1', name: 'Микрозайм', amount: 2_625_000, currency: 'UZS', date: '2026-03-20', ...patch }],
      },
    })

  it('уходит из списка и списывается с «на руках»', () => {
    const s = reducer(withExpense(), { type: 'payOneTime', id: 'o1', now: NOW })
    expect(s.doc.fin.oneTime).toEqual([])
    expect(s.doc.fin.onHand).toBe(5_000_000 - 2_625_000)
  })

  it('расход в чужой валюте списывается в пересчёте, а не один к одному', () => {
    const s = reducer(withExpense({ amount: 100, currency: 'USD' }), { type: 'payOneTime', id: 'o1', now: NOW })
    // 100 $ по курсу 12500 — это 1 250 000 сум, а не 100 сум
    expect(s.doc.fin.onHand).toBe(5_000_000 - 1_250_000)
  })

  it('«на руках» не уходит в минус, даже если расход больше остатка', () => {
    const state = initialState({
      ...defaultDoc(NOW),
      fin: { ...defaultDoc(NOW).fin, onHand: 100, oneTime: [{ id: 'o1', name: 'X', amount: 5000, currency: 'UZS', date: '' }] },
    })
    const s = reducer(state, { type: 'payOneTime', id: 'o1', now: NOW })
    expect(s.doc.fin.onHand).toBe(0)
  })

  it('неизвестный id — без изменений', () => {
    const before = withExpense()
    const s = reducer(before, { type: 'payOneTime', id: 'ghost', now: NOW })
    expect(s.doc.fin).toBe(before.doc.fin)
  })
})

describe('mergeCloud', () => {
  it('сливает с тем, что на экране сейчас, а не с тем, что было при запросе', () => {
    // база снята, пока летел запрос — человек успел нажать ещё раз; эта правка
    // обязана попасть в результат, иначе слияние само становится потерей данных
    const base = normalize(defaultDoc(NOW), NOW)
    const cloud = normalize({ ...base, fin: { ...base.fin, cushion: 500 } }, NOW)

    let state: AppState = { doc: base, celebratingId: null }
    state = reducer(state, { type: 'patchFinance', patch: { onHand: 700 }, now: NOW })
    state = reducer(state, { type: 'mergeCloud', base, cloud, now: NOW })

    expect(state.doc.fin.onHand).toBe(700)
    expect(state.doc.fin.cushion).toBe(500)
  })

  it('закрывает поздравление, как и полная замена документа', () => {
    const base = normalize(defaultDoc(NOW), NOW)
    const state = reducer(
      { doc: base, celebratingId: 's1' } as AppState,
      { type: 'mergeCloud', base, cloud: base, now: NOW },
    )
    expect(state.celebratingId).toBeNull()
  })
})

describe('поступление денег', () => {
  it('сумма идёт и в планку месяца, и на руки', () => {
    const base = normalize(defaultDoc(NOW), NOW)
    const start: AppState = {
      doc: { ...base, fin: { ...base.fin, got: 100, onHand: 50 } },
      celebratingId: null,
    }
    const s = reducer(start, { type: 'addIncome', amount: 400, now: NOW })
    expect(s.doc.fin.got).toBe(500)
    expect(s.doc.fin.onHand).toBe(450)
  })

  it('баланс меняется ровно на внесённую сумму', () => {
    // roundMoney — правило показа (сотни до целых); округлять им сам баланс
    // значило бы менять его на величину, которую никто не вводил
    const base = normalize(defaultDoc(NOW), NOW)
    const start: AppState = {
      doc: { ...base, fin: { ...base.fin, got: 0, onHand: 99.6 } },
      celebratingId: null,
    }
    const s = reducer(start, { type: 'addIncome', amount: 1, now: NOW })
    expect(s.doc.fin.onHand).toBeCloseTo(100.6, 5)
  })

  it('мелкая сумма не теряется', () => {
    const base = normalize(defaultDoc(NOW), NOW)
    const start: AppState = {
      doc: { ...base, fin: { ...base.fin, got: 5000, onHand: 3000 } },
      celebratingId: null,
    }
    const s = reducer(start, { type: 'addIncome', amount: 0.4, now: NOW })
    expect(s.doc.fin.got).toBeCloseTo(5000.4, 5)
    expect(s.doc.fin.onHand).toBeCloseTo(3000.4, 5)
  })

  it('после полуночи первого числа деньги идут новому месяцу, а не прошлому', () => {
    // вкладку держат открытой сутками: без перевода месяца здесь июль закрылся
    // бы как «планка взята», а такую отметку в облаке уже не отменить
    const base = normalize(defaultDoc(NOW), NOW)
    const july: AppState = {
      doc: { ...base, fin: { ...base.fin, monthKey: '2026-07', goal: 5000, got: 4700, onHand: 0 } },
      celebratingId: null,
    }
    const august = new Date('2026-08-01T00:05:00').getTime()
    const s = reducer(july, { type: 'addIncome', amount: 400, now: august })

    expect(s.doc.fin.monthKey).toBe('2026-08')
    expect(s.doc.fin.got).toBe(400)
    expect(s.doc.fin.hist['2026-07']).toBe(false)
    expect(s.doc.fin.onHand).toBe(400)
  })

  it('ноль и мусор ничего не меняют', () => {
    const base = normalize(defaultDoc(NOW), NOW)
    const start: AppState = { doc: base, celebratingId: null }
    // finalize всегда пересобирает документ, поэтому сравниваем сами финансы
    expect(reducer(start, { type: 'addIncome', amount: 0, now: NOW }).doc.fin).toBe(base.fin)
    expect(reducer(start, { type: 'addIncome', amount: -5, now: NOW }).doc.fin).toBe(base.fin)
  })
})

describe('приоритет идей', () => {
  const mk = (id: string, category = 'Разное') => ({
    id,
    title: id,
    category,
    text: '',
    links: [],
    images: [],
    checklist: [],
    done: false,
    createdAt: '2026-08-20T10:00:00.000Z',
  })

  const start = (ideas: ReturnType<typeof mk>[]): AppState => {
    const base = normalize(defaultDoc(NOW), NOW)
    return { doc: { ...base, ideas }, celebratingId: null }
  }

  it('звезда поднимает идею наверх', () => {
    const s = reducer(start([mk('a'), mk('b'), mk('c')]), { type: 'toggleIdeaPin', id: 'c', now: NOW })
    expect(s.doc.ideas.map((i) => i.id)).toEqual(['c', 'a', 'b'])
    expect(s.doc.ideas[0]!.pinned).toBe(true)
  })

  it('перетаскивание меняет порядок в пределах видимых', () => {
    const s = reducer(start([mk('a'), mk('b'), mk('c')]), {
      type: 'moveIdea',
      id: 'a',
      index: 2,
      scope: ['a', 'b', 'c'],
      now: NOW,
    })
    expect(s.doc.ideas.map((i) => i.id)).toEqual(['b', 'c', 'a'])
  })

  it('при фильтре по категории скрытые идеи остаются на своих местах', () => {
    const s = reducer(start([mk('a', 'A'), mk('x', 'B'), mk('b', 'A')]), {
      type: 'moveIdea',
      id: 'b',
      index: 0,
      scope: ['a', 'b'],
      now: NOW,
    })
    expect(s.doc.ideas.map((i) => i.id)).toEqual(['b', 'x', 'a'])
  })
})

describe('«задержался»', () => {
  const acts = () => defaultDoc(NOW).acts
  const withEntries = (entries: Doc['entries']): AppState => ({
    doc: { ...normalize(defaultDoc(NOW), NOW), entries },
    celebratingId: null,
  })

  it('время переезжает во встык идущую запись, текущая стартует заново', () => {
    const a1 = acts()[0]!.id
    const a2 = acts()[1]!.id
    const start = withEntries([
      { id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T11:00:00.000Z' },
      { id: 'e2', actId: a2, start: '2026-03-15T11:00:00.000Z', end: null },
    ])
    // нажали «домой» в 11:00, задержали до 11:15
    const now = new Date('2026-03-15T11:15:00.000Z').getTime()
    const s = reducer(start, { type: 'lateSwitch', now })

    const e1 = s.doc.entries.find((e) => e.id === 'e1')!
    const e2 = s.doc.entries.find((e) => e.id === 'e2')!
    expect(e1.end).toBe('2026-03-15T11:15:00.000Z') // 15 минут переехали сюда
    expect(e2.start).toBe('2026-03-15T11:15:00.000Z') // текущая — с нуля от нажатия
    expect(e2.end).toBeNull()
  })

  it('зазор между записями сохраняется, а не заметается', () => {
    const a1 = acts()[0]!.id
    const a2 = acts()[1]!.id
    const start = withEntries([
      { id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T10:50:00.000Z' },
      { id: 'e2', actId: a2, start: '2026-03-15T11:00:00.000Z', end: null }, // 10-минутный зазор перед e2
    ])
    const now = new Date('2026-03-15T11:20:00.000Z').getTime()
    const s = reducer(start, { type: 'lateSwitch', now })
    const e1 = s.doc.entries.find((e) => e.id === 'e1')!
    // 20 минут переноса прибавились к 10:50, зазор в 10 минут остаётся зазором
    expect(e1.end).toBe('2026-03-15T11:10:00.000Z')
  })

  it('нет идущей записи — ничего не меняет', () => {
    const a1 = acts()[0]!.id
    const start = withEntries([
      { id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T11:00:00.000Z' },
    ])
    const s = reducer(start, { type: 'lateSwitch', now: NOW })
    expect(s.doc.entries).toEqual(start.doc.entries)
  })

  it('идущая — первая запись документа: переносить некуда, ничего не меняет', () => {
    const a1 = acts()[0]!.id
    const start = withEntries([{ id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: null }])
    const now = new Date('2026-03-15T10:15:00.000Z').getTime()
    const s = reducer(start, { type: 'lateSwitch', now })
    expect(s.doc.entries).toEqual(start.doc.entries)
  })

  it('нажали сразу же (ничего не прошло) — ничего не меняет', () => {
    const a1 = acts()[0]!.id
    const a2 = acts()[1]!.id
    const start = withEntries([
      { id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T11:00:00.000Z' },
      { id: 'e2', actId: a2, start: '2026-03-15T11:00:00.000Z', end: null },
    ])
    const s = reducer(start, { type: 'lateSwitch', now: new Date('2026-03-15T11:00:00.000Z').getTime() })
    expect(s.doc.entries).toEqual(start.doc.entries)
  })

  it('повторное нажатие переносит ещё раз накопившееся время', () => {
    const a1 = acts()[0]!.id
    const a2 = acts()[1]!.id
    const start = withEntries([
      { id: 'e1', actId: a1, start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T11:00:00.000Z' },
      { id: 'e2', actId: a2, start: '2026-03-15T11:00:00.000Z', end: null },
    ])
    const once = reducer(start, { type: 'lateSwitch', now: new Date('2026-03-15T11:10:00.000Z').getTime() })
    const twice = reducer(once, { type: 'lateSwitch', now: new Date('2026-03-15T11:20:00.000Z').getTime() })
    const e1 = twice.doc.entries.find((e) => e.id === 'e1')!
    const e2 = twice.doc.entries.find((e) => e.id === 'e2')!
    expect(e1.end).toBe('2026-03-15T11:20:00.000Z')
    expect(e2.start).toBe('2026-03-15T11:20:00.000Z')
  })
})

describe('«Отменить» — возврат удалённого на прежнее место', () => {
  const A_NOW = { now: NOW }

  it('идея возвращается ровно туда, откуда её удалили: порядок — это приоритет', () => {
    const list = [idea({ id: 'i1' }), idea({ id: 'i2' }), idea({ id: 'i3' })]
    const start = stateWith({ ideas: list })
    const gone = run(start, { type: 'deleteIdea', id: 'i2', ...A_NOW })
    const back = run(gone, { type: 'restore', target: 'ideas', item: list[1]!, index: 1, ...A_NOW })
    expect(back.doc.ideas.map((i) => i.id)).toEqual(['i1', 'i2', 'i3'])
    expect(back.doc.ideas).toEqual(start.doc.ideas)
  })

  it('повторное «Отменить» ничего не удваивает — запись узнаётся по id', () => {
    const it1 = idea({ id: 'i1' })
    const start = stateWith({ ideas: [it1] })
    const gone = run(start, { type: 'deleteIdea', id: 'i1', ...A_NOW })
    const twice = run(
      gone,
      { type: 'restore', target: 'ideas', item: it1, index: 0, ...A_NOW },
      { type: 'restore', target: 'ideas', item: it1, index: 0, ...A_NOW },
    )
    expect(twice.doc.ideas).toEqual([it1])
  })

  it('полный список не режется: возврат отменяется, чужая запись не выбрасывается', () => {
    const many = Array.from({ length: 100 }, (_, i) => idea({ id: 'i' + i }))
    const start = stateWith({ ideas: many })
    const back = run(start, {
      type: 'restore',
      target: 'ideas',
      item: idea({ id: 'lost' }),
      index: 0,
      ...A_NOW,
    })
    // редьюсер всегда обновляет снимок дня, поэтому сравниваем сам список
    expect(back.doc.ideas).toEqual(start.doc.ideas)
  })

  it('запись «Смотреть» возвращается без штампа updatedAt — очередь не перетасовывается', () => {
    const s1 = show({ id: 'sh1', updatedAt: '2026-01-01T00:00:00.000Z' })
    const start = stateWith({ lib: { ...defaultDoc(NOW).lib, shows: [s1] } })
    const gone = run(start, { type: 'deleteLibItem', kind: 'show', id: 'sh1', ...A_NOW })
    const back = run(gone, { type: 'restore', target: 'shows', item: s1, index: 0, ...A_NOW })
    expect(back.doc.lib.shows[0]!.updatedAt).toBe('2026-01-01T00:00:00.000Z')
  })

  it('запись трекера возвращается в порядке по времени', () => {
    const entries: Doc['entries'] = [
      { id: 'e1', actId: 'a1', start: '2026-03-15T08:00:00.000Z', end: '2026-03-15T09:00:00.000Z' },
      { id: 'e2', actId: 'a2', start: '2026-03-15T09:00:00.000Z', end: '2026-03-15T10:00:00.000Z' },
      { id: 'e3', actId: 'a1', start: '2026-03-15T10:00:00.000Z', end: '2026-03-15T11:00:00.000Z' },
    ]
    const start = stateWith({ entries })
    const gone = run(start, { type: 'deleteEntry', id: 'e2', ...A_NOW })
    const back = run(gone, { type: 'restore', target: 'entries', item: entries[1]!, index: 1, ...A_NOW })
    expect(back.doc.entries.map((e) => e.id)).toEqual(['e1', 'e2', 'e3'])
  })

  it('идущая запись возвращается закрытой, если за это время запустили другую', () => {
    const running: Doc['entries'][number] = {
      id: 'e1',
      actId: 'a1',
      start: '2026-03-15T08:00:00.000Z',
      end: null,
    }
    const other: Doc['entries'][number] = {
      id: 'e2',
      actId: 'a2',
      start: '2026-03-15T09:00:00.000Z',
      end: null,
    }
    const start = stateWith({ entries: [other] })
    const back = run(start, { type: 'restore', target: 'entries', item: running, index: 0, ...A_NOW })
    // двух идущих быть не может: вернувшаяся закрывается началом следующей
    expect(runningEntry(back.doc.entries)!.id).toBe('e2')
    expect(back.doc.entries.find((e) => e.id === 'e1')!.end).toBe('2026-03-15T09:00:00.000Z')
  })

  it('кнопка трекера возвращается вместе с цепочкой и идущей записью', () => {
    const list = defaultDoc(NOW).acts.slice(0, 3)
    const target = list[1]!
    const prev = { ...list[0]!, nextId: target.id }
    const entries: Doc['entries'] = [
      { id: 'e1', actId: target.id, start: '2026-03-15T08:00:00.000Z', end: null },
    ]
    const start = stateWith({ acts: [prev, target, list[2]!], entries })
    const gone = run(start, { type: 'deleteAct', id: target.id, ...A_NOW })
    expect(gone.doc.acts.find((a) => a.id === prev.id)!.nextId).toBeUndefined()
    expect(gone.doc.entries[0]!.end).not.toBeNull()

    const back = run(gone, {
      type: 'restoreAct',
      act: target,
      index: 1,
      relink: [prev.id],
      reopenEntryId: 'e1',
      ...A_NOW,
    })
    expect(back.doc.acts.map((a) => a.id)).toEqual([prev.id, target.id, list[2]!.id])
    expect(back.doc.acts.find((a) => a.id === prev.id)!.nextId).toBe(target.id)
    expect(back.doc.entries[0]!.end).toBeNull()
  })

  it('цепочку не навязываем тем, кому её успели переназначить', () => {
    const list = defaultDoc(NOW).acts.slice(0, 3)
    const target = list[1]!
    const prev = { ...list[0]!, nextId: list[2]!.id }
    const start = stateWith({ acts: [prev, list[2]!] })
    const back = run(start, {
      type: 'restoreAct',
      act: target,
      index: 1,
      relink: [prev.id],
      reopenEntryId: null,
      ...A_NOW,
    })
    expect(back.doc.acts.find((a) => a.id === prev.id)!.nextId).toBe(list[2]!.id)
  })

  it('идущую запись не переоткрываем, если уже идёт другая', () => {
    const list = defaultDoc(NOW).acts.slice(0, 2)
    const target = list[0]!
    const entries: Doc['entries'] = [
      { id: 'e1', actId: target.id, start: '2026-03-15T08:00:00.000Z', end: '2026-03-15T09:00:00.000Z' },
      { id: 'e2', actId: list[1]!.id, start: '2026-03-15T09:00:00.000Z', end: null },
    ]
    const start = stateWith({ acts: [list[1]!], entries })
    const back = run(start, {
      type: 'restoreAct',
      act: target,
      index: 0,
      relink: [],
      reopenEntryId: 'e1',
      ...A_NOW,
    })
    expect(back.doc.entries.find((e) => e.id === 'e1')!.end).toBe('2026-03-15T09:00:00.000Z')
    expect(runningEntry(back.doc.entries)!.id).toBe('e2')
  })

  it('запись истории сектора возвращается на своё место', () => {
    const sector = goalAt(0, 1000)
    const start = stateWith({ sectors: [sector] })
    const rec = start.doc.sectors[0]!.history[0]!
    const gone = run(start, { type: 'deleteHistoryEntry', id: sector.id, historyId: rec.id, ...A_NOW })
    expect(gone.doc.sectors[0]!.history).toHaveLength(0)
    const back = run(gone, { type: 'restoreHistory', sectorId: sector.id, item: rec, index: 0, ...A_NOW })
    expect(back.doc.sectors[0]!.history).toEqual([rec])
  })
})

describe('полка завершённого — вернуть или убрать', () => {
  const A_NOW = { now: NOW }

  const doneRec = (patch: Partial<import('../types').LibDone> = {}): import('../types').LibDone => ({
    id: 'ld1',
    kind: 'book',
    title: 'Атомные привычки',
    byline: 'Джеймс Клир',
    color: '#22d3ee',
    startedAt: '2026-01-01T00:00:00.000Z',
    finishedAt: '2026-02-01T00:00:00.000Z',
    quote: '',
    ...patch,
  })

  it('запись убирается с полки и возвращается «Отменить» на своё место', () => {
    const rec = doneRec()
    const start = stateWith({ lib: { ...defaultDoc(NOW).lib, done: [rec] } })
    const gone = run(start, { type: 'deleteDone', id: 'ld1', ...A_NOW })
    expect(gone.doc.lib.done).toHaveLength(0)
    const back = run(gone, { type: 'restore', target: 'done', item: rec, index: 0, ...A_NOW })
    expect(back.doc.lib.done).toEqual([rec])
  })

  it('книга возвращается в список и уходит с полки одним действием', () => {
    const rec = doneRec()
    const start = stateWith({ lib: { ...defaultDoc(NOW).lib, done: [rec] } })
    const book = A.newBook(rec.title, rec.byline, rec.color, 0, 0)
    const back = run(start, { type: 'returnDone', doneId: rec.id, target: 'books', item: book, ...A_NOW })
    expect(back.doc.lib.done).toHaveLength(0)
    expect(back.doc.lib.books.map((b) => b.title)).toEqual(['Атомные привычки'])
    expect(back.doc.lib.books[0]!.author).toBe('Джеймс Клир')
  })

  it('у «Смотреть» подпись превращается обратно в категорию, в том числе свою', () => {
    const builtin = A.returnDone(doneRec({ id: 'l1', kind: 'show', byline: 'Дорама' }))
    const custom = A.returnDone(doneRec({ id: 'l2', kind: 'show', byline: 'Стендапы' }))
    expect(builtin && 'item' in builtin ? (builtin.item as Show).kind : null).toBe('dorama')
    expect(custom && 'item' in custom ? (custom.item as Show).kind : null).toBe('Стендапы')
  })

  it('видео вернуть нельзя — без ссылки от записи ничего не осталось', () => {
    expect(A.returnDone(doneRec({ kind: 'video' }))).toBeNull()
  })
})

describe('категории «Смотреть» живут отдельно от записей', () => {
  const A_NOW = { now: NOW }
  const libWith = (shows: Show[], showKinds: string[] = []) => ({
    ...defaultDoc(NOW).lib,
    shows,
    showKinds,
  })

  it('сохранение записи заводит её категорию и не дублирует', () => {
    let s = stateWith({ lib: libWith([]) })
    s = run(s, { type: 'saveShow', show: show({ id: 'a', kind: 'Стендапы' }), ...A_NOW })
    expect(s.doc.lib.showKinds).toEqual(['Стендапы'])
    s = run(s, { type: 'saveShow', show: show({ id: 'b', kind: 'Стендапы' }), ...A_NOW })
    expect(s.doc.lib.showKinds).toEqual(['Стендапы'])
  })

  it('удаление последней записи категорию не трогает — это главное в правке', () => {
    const start = stateWith({ lib: libWith([show({ id: 'a', kind: 'dorama' })], ['dorama']) })
    const gone = run(start, { type: 'deleteLibItem', kind: 'show', id: 'a', ...A_NOW })
    expect(gone.doc.lib.shows).toHaveLength(0)
    expect(gone.doc.lib.showKinds).toEqual(['dorama'])
  })

  it('категорию можно завести без единой записи и вернуть на прежнее место', () => {
    let s = stateWith({ lib: libWith([], ['dorama', 'anime']) })
    s = run(s, { type: 'addShowKind', name: 'Лекции', index: 1, ...A_NOW })
    expect(s.doc.lib.showKinds).toEqual(['dorama', 'Лекции', 'anime'])
    // повтор не удваивает
    s = run(s, { type: 'addShowKind', name: 'Лекции', index: 0, ...A_NOW })
    expect(s.doc.lib.showKinds).toEqual(['dorama', 'Лекции', 'anime'])
  })

  it('переименование переносит записи и сливает с существующей категорией', () => {
    const start = stateWith({
      lib: libWith([show({ id: 'a', kind: 'Стендап' }), show({ id: 'b', kind: 'Лекции' })], ['Стендап', 'Лекции']),
    })
    const renamed = run(start, { type: 'renameShowKind', from: 'Стендап', to: 'Стендапы', ...A_NOW })
    expect(renamed.doc.lib.showKinds).toEqual(['Стендапы', 'Лекции'])
    expect(renamed.doc.lib.shows.find((x) => x.id === 'a')!.kind).toBe('Стендапы')

    const merged = run(renamed, { type: 'renameShowKind', from: 'Стендапы', to: 'Лекции', ...A_NOW })
    expect(merged.doc.lib.showKinds).toEqual(['Лекции'])
    expect(merged.doc.lib.shows.every((x) => x.kind === 'Лекции')).toBe(true)
  })

  it('встроенный вид переименовать нельзя — его подпись знает само приложение', () => {
    const start = stateWith({ lib: libWith([show({ id: 'a', kind: 'dorama' })], ['dorama']) })
    const after = run(start, { type: 'renameShowKind', from: 'dorama', to: 'Дорамки', ...A_NOW })
    expect(after.doc.lib.showKinds).toEqual(['dorama'])
    expect(after.doc.lib.shows[0]!.kind).toBe('dorama')
  })

  it('занятую категорию не удаляем, пустую — да', () => {
    const busy = stateWith({ lib: libWith([show({ id: 'a', kind: 'dorama' })], ['dorama', 'Лекции']) })
    const kept = run(busy, { type: 'deleteShowKind', name: 'dorama', ...A_NOW })
    expect(kept.doc.lib.showKinds).toEqual(['dorama', 'Лекции'])

    const dropped = run(busy, { type: 'deleteShowKind', name: 'Лекции', ...A_NOW })
    expect(dropped.doc.lib.showKinds).toEqual(['dorama'])
  })
})

describe('саморазвитие — роадмап и английский', () => {
  it('отметка темы ставится и снимается, снятие удаляет ключ', () => {
    const s0 = stateWith({})
    const s1 = run(s0, A.toggleRoadmap('js-event-loop'))
    expect(Object.keys(s1.doc.study.roadmap)).toEqual(['js-event-loop'])
    const s2 = run(s1, A.toggleRoadmap('js-event-loop'))
    expect(s2.doc.study.roadmap).toEqual({})
  })

  it('день английского собирается из патчей, опустевший — исчезает', () => {
    const s1 = run(stateWith({}), A.setStudyDay('2026-03-15', { grammar: true }), A.setStudyDay('2026-03-15', { note: 'юнит 5' }))
    expect(s1.doc.study.english['2026-03-15']).toEqual({ grammar: true, speak: false, input: false, note: 'юнит 5' })
    const s2 = run(s1, A.setStudyDay('2026-03-15', { grammar: false, note: '' }))
    expect(s2.doc.study.english).toEqual({})
  })

  it('замер уровня добавляется наверх, правится на месте и удаляется', () => {
    const a = { id: 'lv1', d: '2026-03-01', test: 'EF SET', result: 'A2' }
    const b = { id: 'lv2', d: '2026-03-15', test: 'созвон', result: '20 минут' }
    const s1 = run(stateWith({}), A.saveLevel(a), A.saveLevel(b))
    expect(s1.doc.study.levels.map((l) => l.id)).toEqual(['lv2', 'lv1'])
    const s2 = run(s1, A.saveLevel({ ...a, result: 'A2+' }), A.deleteLevel('lv2'))
    expect(s2.doc.study.levels).toEqual([{ ...a, result: 'A2+' }])
  })
})

describe('сброс модулей — колесо, привычки, финансы', () => {
  const habit = (id: string, name: string) => ({
    id,
    type: 'do' as const,
    name,
    color: '#34d399',
    done: [],
    record: 0,
    start: new Date(NOW).toISOString(),
    best: 0,
    slips: [],
    riskHour: null,
    logs: {},
    note: '',
    createdAt: new Date(NOW).toISOString(),
  })

  function loaded(): AppState {
    const d = defaultDoc(NOW)
    d.habits = [habit('h1', 'Спорт'), habit('h2', 'Udemy урок')]
    d.reminders = [{ id: 'r1', name: 'Обновить резюме', intervalDays: 30, lastDone: null, createdAt: new Date(NOW).toISOString() }]
    d.fin = {
      ...d.fin,
      goal: 5_000_000,
      got: 1_000_000,
      hist: { '2026-02': true },
      onHand: 700_000,
      cushion: 300_000,
      nextIncome: '2026-04-01',
      mandatory: [{ id: 'm1', name: 'Интернет', amount: 150_000, currency: 'UZS', day: 5 }],
      oneTime: [
        { id: 'o1', name: 'Долг Алишеру', amount: 100, currency: 'USD', date: '' },
        { id: 'o2', name: 'Д/Р мамы', amount: 500_000, currency: 'UZS', date: '2026-05-10' },
      ],
    }
    return initialState(d)
  }

  it('колесо: сферы и снимки пусты, архив цел', () => {
    const s = run(loaded(), A.resetModules({ wheel: true, habitsKeep: null, finance: false }))
    expect(s.doc.sectors).toEqual([])
    // редьюсер после любого действия дописывает снимок за сегодня — он пуст
    expect(Object.values(s.doc.snapshots).every((sn) => sn.sectors.length === 0)).toBe(true)
    expect(s.doc.habits.length).toBe(2)
    expect(s.doc.fin.goal).toBe(5_000_000)
  })

  it('привычки: остаются только перечисленные, напоминания не трогаются', () => {
    const s = run(loaded(), A.resetModules({ wheel: false, habitsKeep: ['h2'], finance: false }))
    expect(s.doc.habits.map((h) => h.name)).toEqual(['Udemy урок'])
    expect(s.doc.reminders.map((r) => r.name)).toEqual(['Обновить резюме'])
    expect(s.doc.sectors.length).toBe(2)
  })

  it('финансы: планка и суммы обнулены, обязательные, долги и дни рождения на месте', () => {
    const s = run(loaded(), { type: 'resetModules', wheel: false, habitsKeep: null, finance: true, now: NOW })
    const f = s.doc.fin
    expect([f.goal, f.got, f.onHand, f.cushion, f.nextIncome]).toEqual([0, 0, 0, 0, ''])
    expect(f.hist).toEqual({})
    expect(f.monthKey).toBe('2026-03')
    expect(f.mandatory.map((m) => m.name)).toEqual(['Интернет'])
    expect(f.oneTime.map((o) => o.name)).toEqual(['Долг Алишеру', 'Д/Р мамы'])
  })

  it('результат сброса — валидный документ: normalize ничего не меняет', () => {
    const s = run(loaded(), A.resetModules({ wheel: true, habitsKeep: [], finance: true }))
    expect(normalize(s.doc, NOW)).toEqual(s.doc)
  })
})
