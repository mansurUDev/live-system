import { describe, expect, it } from 'vitest'
import { defaultDoc } from './defaults'
import { mergeDoc } from './merge'
import { normalize } from './normalize'
import { emptyStudy, normStudy } from './normalizeModules'
import { isPhaseNow, nextTopic, PLAN_START_DEFAULT, planStart, planWeek, ROADMAP, ROADMAP_IDS, ROADMAP_TOPICS } from '../roadmap'
import { BRANDS } from '../brands'
import type { Doc } from '../types'

const NOW = Date.parse('2026-09-20T09:00:00.000Z')
const NOW_ISO = new Date(NOW).toISOString()

function doc(patch: (d: Doc) => void = () => {}): Doc {
  const d = normalize(defaultDoc(NOW), NOW)
  patch(d)
  return normalize(d, NOW)
}

describe('роадмап — содержимое', () => {
  it('id тем уникальны и известны нормализации', () => {
    const ids = ROADMAP_TOPICS.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThan(40)
    for (const id of ids) expect(ROADMAP_IDS.has(id)).toBe(true)
  })

  it('у каждой темы есть название, шаг «что сделать» и критерий', () => {
    for (const t of ROADMAP_TOPICS) {
      expect(t.title.length).toBeGreaterThanOrEqual(2)
      expect(t.how.length).toBeGreaterThan(20)
      expect(t.hint.length).toBeGreaterThan(5)
    }
  })

  it('иконки — только настоящие логотипы, эмодзи в роадмапе нет', () => {
    for (const t of ROADMAP_TOPICS) {
      for (const b of [t.brand, t.groupBrand]) if (b !== null) expect(BRANDS[b].path.length).toBeGreaterThan(20)
    }
    // у темы свой логотип только там, где он отличается от логотипа группы
    expect(ROADMAP_TOPICS.filter((t) => t.brand !== null && t.brand === t.groupBrand)).toEqual([])
    expect(JSON.stringify(ROADMAP)).not.toMatch(/\p{Extended_Pictographic}/u)
  })

  it('неделя плана считается от даты старта, первая неделя — 1', () => {
    expect(planWeek('2026-09-13', Date.parse('2026-09-13T10:00:00'))).toBe(1)
    expect(planWeek('2026-09-13', Date.parse('2026-09-19T23:00:00'))).toBe(1)
    expect(planWeek('2026-09-13', Date.parse('2026-09-20T01:00:00'))).toBe(2)
    expect(planWeek('2026-09-13', Date.parse('2026-01-01T00:00:00'))).toBe(1)
    expect(planWeek('', NOW)).toBe(1)
  })

  it('отсчёт недель идёт с пересборки плана: сентябрьский старт относится к прежнему роадмапу', () => {
    expect(planStart('2026-09-13')).toBe(PLAN_START_DEFAULT)
    expect(planStart('2027-02-01')).toBe('2027-02-01')
    expect(planStart('')).toBe(PLAN_START_DEFAULT)
    expect(planWeek(planStart('2026-09-13'), Date.parse('2026-12-25T10:00:00'))).toBe(1)
  })

  it('отметки по темам прежнего роадмапа нормализация не выбрасывает, в счётчики они не идут', () => {
    expect(ROADMAP_IDS.has('html-semantic')).toBe(true)
    expect(ROADMAP_TOPICS.some((t) => t.id === 'html-semantic')).toBe(false)
  })

  it('у каждой фазы есть строка «зачем»', () => {
    for (const p of ROADMAP) expect(p.goal.length).toBeGreaterThan(20)
  })

  it('«сейчас» — фазы, чьё окно накрывает неделю; служебные не считаются', () => {
    const base = ROADMAP.find((p) => p.id === 'base')!
    const ai = ROADMAP.find((p) => p.id === 'ai')!
    const always = ROADMAP.find((p) => p.id === 'always')!
    const game = ROADMAP.find((p) => p.id === 'game')!
    expect(isPhaseNow(base, 1)).toBe(true)
    expect(isPhaseNow(base, 4)).toBe(false)
    expect(isPhaseNow(ai, 20)).toBe(true)
    expect(isPhaseNow(always, 20)).toBe(false)
    // игра идёт параллельно и не перебивает главную линию ни на одной неделе
    for (const w of [1, 10, 24, 40]) expect(isPhaseNow(game, w)).toBe(false)
  })

  it('игра не предлагается как следующая тема, пока есть незакрытое по главной линии', () => {
    expect(nextTopic({}, 1)!.phase).not.toBe('game')
    const done: Record<string, string> = {}
    for (const t of ROADMAP_TOPICS.filter((t) => t.phase !== 'game')) done[t.id] = NOW_ISO
    expect(nextTopic(done, 1)!.phase).toBe('game')
  })

  it('следующая тема — первая неотмеченная из текущих фаз', () => {
    const first = nextTopic({}, 1)!
    expect(first.phase).toBe('base')
    const done: Record<string, string> = {}
    for (const t of ROADMAP_TOPICS.filter((t) => t.phase === 'base' || t.phase === 'net')) done[t.id] = NOW_ISO
    expect(nextTopic(done, 1)!.phase).not.toBe('base')
    const all: Record<string, string> = {}
    for (const t of ROADMAP_TOPICS) all[t.id] = NOW_ISO
    expect(nextTopic(all, 1)).toBeNull()
  })
})

describe('study — нормализация', () => {
  it('документ без модуля получает пустой', () => {
    const d = normalize({ v: 13, sectors: [] }, NOW)
    expect(d.study).toEqual(emptyStudy())
  })

  it('отметка по незнакомой теме выбрасывается, знакомая остаётся с валидным моментом', () => {
    const s = normStudy({ roadmap: { 'js-event-loop': '2026-09-15T10:00:00.000Z', 'nope': NOW_ISO, 'pg-tx': 'мусор' } }, NOW_ISO)
    expect(Object.keys(s.roadmap).sort()).toEqual(['js-event-loop', 'pg-tx'])
    expect(s.roadmap['pg-tx']).toBe(NOW_ISO)
  })

  it('пустой день английского не хранится, мусорные ключи отбрасываются, заметка режется', () => {
    const s = normStudy(
      {
        english: {
          '2026-09-14': { grammar: 1, speak: 0, input: false, note: 'x'.repeat(300) },
          '2026-09-15': { grammar: false, speak: false, input: false, note: '' },
          'вчера': { grammar: true },
        },
      },
      NOW_ISO,
    )
    expect(Object.keys(s.english)).toEqual(['2026-09-14'])
    expect(s.english['2026-09-14']).toEqual({ grammar: true, speak: false, input: false, note: 'x'.repeat(200) })
  })

  it('замеры уровня получают фолбэки, дата старта — только YYYY-MM-DD', () => {
    const s = normStudy({ levels: [{ result: 'B1' }], startedAt: '13.09.2026' }, NOW_ISO)
    expect(s.levels).toEqual([{ id: 'lv0', d: '2026-09-20', test: 'Замер', result: 'B1' }])
    expect(s.startedAt).toBe('')
    expect(normStudy({ startedAt: '2026-09-13' }, NOW_ISO).startedAt).toBe('2026-09-13')
  })

  it('идемпотентна', () => {
    const once = doc((d) => {
      d.study.roadmap['html-semantic'] = NOW_ISO
      d.study.english['2026-09-19'] = { grammar: true, speak: true, input: false, note: 'юнит 3' }
      d.study.levels.push({ id: 'lv1', d: '2026-09-19', test: 'EF SET', result: 'A2 (38)' })
      d.study.startedAt = '2026-09-13'
    })
    expect(normalize(once, NOW)).toEqual(once)
    expect(normalize(JSON.parse(JSON.stringify(once)), NOW)).toEqual(once)
  })
})

describe('study — слияние', () => {
  it('отметки с двух устройств складываются, снятая на одном — не воскресает', () => {
    const base = doc((d) => {
      d.study.roadmap['html-semantic'] = '2026-09-14T10:00:00.000Z'
    })
    const local = doc((d) => {
      d.study.roadmap['html-semantic'] = '2026-09-14T10:00:00.000Z'
      d.study.roadmap['css-flex'] = '2026-09-15T10:00:00.000Z'
    })
    const cloud = doc((d) => {
      // на телефоне сняли html-semantic и отметили js-closures
      d.study.roadmap['js-closures'] = '2026-09-16T10:00:00.000Z'
    })
    const m = mergeDoc(base, local, cloud, NOW)
    expect(Object.keys(m.study.roadmap).sort()).toEqual(['css-flex', 'js-closures'])
  })

  it('день английского: блоки, отмеченные на разных устройствах, складываются', () => {
    const base = doc((d) => {
      d.study.english['2026-09-19'] = { grammar: true, speak: false, input: false, note: '' }
    })
    const local = doc((d) => {
      d.study.english['2026-09-19'] = { grammar: true, speak: true, input: false, note: '' }
    })
    const cloud = doc((d) => {
      d.study.english['2026-09-19'] = { grammar: true, speak: false, input: true, note: 'подкаст' }
    })
    const m = mergeDoc(base, local, cloud, NOW)
    expect(m.study.english['2026-09-19']).toEqual({ grammar: true, speak: true, input: true, note: 'подкаст' })
  })

  it('дата старта и замеры не теряются', () => {
    const base = doc()
    const local = doc((d) => {
      d.study.startedAt = '2026-09-13'
    })
    const cloud = doc((d) => {
      d.study.levels.push({ id: 'lv1', d: '2026-09-19', test: 'EF SET', result: 'A2' })
    })
    const m = mergeDoc(base, local, cloud, NOW)
    expect(m.study.startedAt).toBe('2026-09-13')
    expect(m.study.levels.map((l) => l.id)).toEqual(['lv1'])
  })
})
