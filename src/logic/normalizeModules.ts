import {
  CURRENCY_CODES,
  HEX_RE,
  IDEA_CATEGORY_SUGGESTIONS,
  MAX_BOOKS,
  MAX_BYLINE,
  MAX_COURSES,
  MAX_EXCERPT,
  MAX_EXPENSE_NAME,
  MAX_HABIT_DAYS,
  MAX_HABIT_NAME,
  MAX_HABIT_NOTE,
  MAX_HABITS,
  MAX_IDEA_CATEGORY,
  MAX_IDEA_CHECK_TEXT,
  MAX_IDEA_CHECKS,
  MAX_IDEA_IMAGES,
  MAX_IDEA_LINK_LABEL,
  MAX_IDEA_LINKS,
  MAX_IDEA_TEXT,
  MAX_IDEA_TITLE,
  MAX_IDEAS,
  MAX_LEVEL_CHECKS,
  MAX_LEVEL_TEXT,
  MAX_LIB_DONE,
  MAX_MANDATORY,
  MAX_NOTE_TEXT,
  MAX_NOTES,
  MAX_ONETIME,
  MAX_QUOTE,
  MAX_REMINDER_INTERVAL_DAYS,
  MAX_REMINDER_NAME,
  MAX_REMINDERS,
  MAX_SECTIONS,
  MAX_SHOW_KIND,
  MAX_SHOW_KINDS,
  MAX_SHOW_NUMBER,
  MAX_SHOWS,
  MAX_SLIPS,
  MAX_SLIP_WHY,
  MAX_STUDY_DAYS,
  MAX_STUDY_NOTE,
  MAX_TITLE,
  MAX_VIDEO_NOTE,
  MAX_VIDEO_URL,
  MAX_VIDEOS,
  MIN_REMINDER_INTERVAL_DAYS,
  DEFAULT_REMINDER_INTERVAL_DAYS,
  PAL,
  SHOW_KINDS,
} from '../constants'
import { ROADMAP_IDS } from '../roadmap'
import { monthKeyOf } from './time'
import type {
  Book,
  Course,
  CurrencyCode,
  Finance,
  Habit,
  Idea,
  IdeaCheck,
  IdeaLink,
  LevelCheck,
  Library,
  LibDone,
  LibNote,
  MandatoryExpense,
  OneTimeExpense,
  Reminder,
  Show,
  Slip,
  Study,
  StudyDay,
  Video,
} from '../types'

type Unknown = Record<string, unknown>

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/
const MONTH_KEY_RE = /^\d{4}-\d{2}$/

function obj(x: unknown): Unknown {
  return x && typeof x === 'object' ? (x as Unknown) : {}
}

function str(x: unknown, max: number, fallback = ''): string {
  const s = typeof x === 'string' || typeof x === 'number' ? String(x) : ''
  return (s || fallback).slice(0, max)
}

function money(x: unknown): number {
  const n = Number(x)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(n, 1e12))
}

/** Число месяца, когда списывается обязательный расход: 1–31, ноль — не задано */
function monthDay(x: unknown): number {
  const n = Number(x)
  if (!Number.isFinite(n)) return 0
  const d = Math.round(n)
  return d >= 1 && d <= 31 ? d : 0
}

function count(x: unknown): number {
  const n = Number(x)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(Math.round(n), 1e9))
}

function color(x: unknown, i: number): string {
  return typeof x === 'string' && HEX_RE.test(x) ? x : PAL[i % PAL.length]!
}

function iso(x: unknown, fallback: string): string {
  if (typeof x !== 'string') return fallback
  const t = new Date(x).getTime()
  return Number.isFinite(t) ? new Date(t).toISOString() : fallback
}

function dayKey(x: unknown): string {
  return typeof x === 'string' && DAY_KEY_RE.test(x) ? x : ''
}

/** Только http/https — иначе ссылка или превью могли бы принести javascript: из испорченного JSON */
function safeUrl(x: unknown, max: number): string {
  if (typeof x !== 'string' || !x) return ''
  try {
    const parsed = new URL(x)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
  } catch {
    return ''
  }
  return x.slice(0, max)
}

function notes(x: unknown, nowIso: string): LibNote[] {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_NOTES).map((raw) => {
    const n = obj(raw)
    return { d: iso(n.d, nowIso), text: str(n.text, MAX_NOTE_TEXT) }
  })
}

/** Журнал срывов: битые даты выбрасываются, причины обрезаются, свежие — в конце */
function normSlips(x: unknown): Slip[] {
  if (!Array.isArray(x)) return []
  const out: Slip[] = []
  for (const raw of x) {
    const s = obj(raw)
    const t = new Date(String(s.d)).getTime()
    if (!Number.isFinite(t)) continue
    out.push({ d: new Date(t).toISOString(), why: str(s.why, MAX_SLIP_WHY) })
  }
  return out.sort((a, b) => (a.d < b.d ? -1 : 1)).slice(-MAX_SLIPS)
}

/** Замеры по дням: только валидные ключи и минуты в пределах суток */
function normLogs(x: unknown): Record<string, number> {
  const src = obj(x)
  const entries: [string, number][] = []
  for (const [k, v] of Object.entries(src)) {
    if (!DAY_KEY_RE.test(k)) continue
    const n = Number(v)
    if (!Number.isFinite(n) || n < 0 || n >= 1440) continue
    entries.push([k, Math.round(n)])
  }
  return Object.fromEntries(entries.sort().slice(-MAX_HABIT_DAYS))
}

export function normHabits(x: unknown, nowIso: string, version = 0): Habit[] {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_HABITS).map((raw, i) => {
    const h = obj(raw)
    // Number(null) === 0, а ноль — валидный час: без явной проверки «час риска
    // не задан» превращался в полночь при первой же загрузке, и брифинг каждый
    // вечер объявлял опасное время у всех привычек разом.
    const raw0 = h.riskHour
    const riskHour = raw0 === null || raw0 === undefined || raw0 === '' ? NaN : Number(raw0)
    return {
      id: str(h.id, 60, 'h' + i),
      type: h.type === 'quit' ? 'quit' : h.type === 'log' ? 'log' : 'do',
      name: str(h.name, MAX_HABIT_NAME, 'Привычка ' + (i + 1)),
      color: color(h.color, i),
      // отметки — только валидные ключи дней, без повторов
      done: Array.isArray(h.done)
        ? [...new Set(h.done.map(dayKey).filter(Boolean))].sort().slice(-MAX_HABIT_DAYS)
        : [],
      record: count(h.record),
      start: iso(h.start, nowIso),
      best: count(h.best),
      slips: normSlips(h.slips),
      // до v13 ноль почти наверняка означал «не задан» — см. выше; осознанную
      // полночь придётся выбрать заново, это одно нажатие
      riskHour:
        Number.isInteger(riskHour) && riskHour >= 0 && riskHour <= 23 && !(version < 13 && riskHour === 0)
          ? riskHour
          : null,
      logs: normLogs(h.logs),
      note: str(h.note, MAX_HABIT_NOTE),
      createdAt: iso(h.createdAt, nowIso),
    }
  })
}

function intervalDays(x: unknown): number {
  const n = Number(x)
  if (!Number.isFinite(n)) return DEFAULT_REMINDER_INTERVAL_DAYS
  return Math.max(MIN_REMINDER_INTERVAL_DAYS, Math.min(Math.round(n), MAX_REMINDER_INTERVAL_DAYS))
}

function isoOrNull(x: unknown): string | null {
  if (typeof x !== 'string') return null
  const t = new Date(x).getTime()
  return Number.isFinite(t) ? new Date(t).toISOString() : null
}

export function normReminders(x: unknown, nowIso: string): Reminder[] {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_REMINDERS).map((raw, i) => {
    const r = obj(raw)
    return {
      id: str(r.id, 60, 'rm' + i),
      name: str(r.name, MAX_REMINDER_NAME, 'Напоминание ' + (i + 1)),
      intervalDays: intervalDays(r.intervalDays),
      lastDone: isoOrNull(r.lastDone),
      createdAt: iso(r.createdAt, nowIso),
    }
  })
}

export function emptyFinance(now: number): Finance {
  return {
    goal: 0,
    got: 0,
    monthKey: monthKeyOf(now),
    hist: {},
    onHand: 0,
    cushion: 0,
    nextIncome: '',
    mandatory: [],
    oneTime: [],
  }
}

/**
 * Валюта расхода. У документов, созданных до мультивалютности, поля нет — такие
 * суммы вводились в валюте отображения, ею и остаются.
 */
function expenseCurrency(x: unknown, fallback: CurrencyCode): CurrencyCode {
  return typeof x === 'string' && (CURRENCY_CODES as string[]).includes(x) ? (x as CurrencyCode) : fallback
}

export function normFinance(x: unknown, now: number, currency: CurrencyCode): Finance {
  const f = obj(x)
  const empty = emptyFinance(now)
  if (!x || typeof x !== 'object') return empty

  const hist: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(obj(f.hist))) {
    if (MONTH_KEY_RE.test(k)) hist[k] = !!v
  }

  const mandatory: MandatoryExpense[] = Array.isArray(f.mandatory)
    ? f.mandatory.slice(0, MAX_MANDATORY).map((raw, i) => {
        const m = obj(raw)
        return {
          id: str(m.id, 60, 'm' + i),
          name: str(m.name, MAX_EXPENSE_NAME, '—'),
          amount: money(m.amount),
          currency: expenseCurrency(m.currency, currency),
          day: monthDay(m.day),
        }
      })
    : []

  const oneTime: OneTimeExpense[] = Array.isArray(f.oneTime)
    ? f.oneTime.slice(0, MAX_ONETIME).map((raw, i) => {
        const o = obj(raw)
        return {
          id: str(o.id, 60, 'o' + i),
          name: str(o.name, MAX_EXPENSE_NAME, '—'),
          amount: money(o.amount),
          currency: expenseCurrency(o.currency, currency),
          date: dayKey(o.date),
        }
      })
    : []

  return {
    goal: money(f.goal),
    got: money(f.got),
    monthKey: typeof f.monthKey === 'string' && MONTH_KEY_RE.test(f.monthKey) ? f.monthKey : empty.monthKey,
    hist,
    onHand: money(f.onHand),
    cushion: money(f.cushion),
    nextIncome: dayKey(f.nextIncome),
    mandatory,
    oneTime,
  }
}

function showNumber(x: unknown): number {
  return Math.min(count(x), MAX_SHOW_NUMBER)
}

export function emptyLibrary(): Library {
  return { books: [], courses: [], videos: [], shows: [], done: [], showKinds: [] }
}

export function normLibrary(x: unknown, nowIso: string): Library {
  const l = obj(x)

  const books: Book[] = Array.isArray(l.books)
    ? l.books.slice(0, MAX_BOOKS).map((raw, i) => {
        const b = obj(raw)
        const startedAt = iso(b.startedAt, nowIso)
        return {
          id: str(b.id, 60, 'b' + i),
          title: str(b.title, MAX_TITLE, 'Книга'),
          author: str(b.author, MAX_BYLINE),
          color: color(b.color, i),
          pageCur: count(b.pageCur),
          pageTotal: count(b.pageTotal),
          audioCur: count(b.audioCur),
          audioTotal: count(b.audioTotal),
          audioLink: safeUrl(b.audioLink, MAX_VIDEO_URL),
          excerpt: str(b.excerpt, MAX_EXCERPT),
          targetDate: dayKey(b.targetDate),
          notes: notes(b.notes, nowIso),
          startedAt,
          // документы до этой правки поля не знают — свежесть = дате начала
          updatedAt: iso(b.updatedAt, startedAt),
        }
      })
    : []

  const courses: Course[] = Array.isArray(l.courses)
    ? l.courses.slice(0, MAX_COURSES).map((raw, i) => {
        const c = obj(raw)
        return {
          id: str(c.id, 60, 'c' + i),
          title: str(c.title, MAX_TITLE, 'Курс'),
          platform: str(c.platform, MAX_BYLINE),
          color: color(c.color, i + 3),
          pos: str(c.pos, MAX_TITLE),
          minute: count(c.minute),
          sections: Array.isArray(c.sections)
            ? c.sections.slice(0, MAX_SECTIONS).map((rawS, j) => {
                const s = obj(rawS)
                return {
                  id: str(s.id, 60, 'cs' + j),
                  text: str(s.text, MAX_TITLE, 'Раздел ' + (j + 1)),
                  done: !!s.done,
                }
              })
            : [],
          notes: notes(c.notes, nowIso),
          startedAt: iso(c.startedAt, nowIso),
        }
      })
    : []

  const videos: Video[] = Array.isArray(l.videos)
    ? l.videos.slice(0, MAX_VIDEOS).map((raw, i) => {
        const v = obj(raw)
        return {
          id: str(v.id, 60, 'v' + i),
          url: safeUrl(v.url, MAX_VIDEO_URL),
          title: str(v.title, MAX_TITLE, 'Видео'),
          channel: str(v.channel, MAX_BYLINE),
          thumbnail: safeUrl(v.thumbnail, MAX_VIDEO_URL),
          color: color(v.color, i + 6),
          note: str(v.note, MAX_VIDEO_NOTE),
          addedAt: iso(v.addedAt, nowIso),
        }
      })
    : []

  const shows: Show[] = Array.isArray(l.shows)
    ? l.shows.slice(0, MAX_SHOWS).map((raw, i) => {
        const s = obj(raw)
        const startedAt = iso(s.startedAt, nowIso)
        // рейтинг 0–10 с шагом 0.1; всё кривое схлопывается в «не указан»
        const rawRating = Number(s.rating)
        const rating = Number.isFinite(rawRating) ? Math.round(Math.min(10, Math.max(0, rawRating)) * 10) / 10 : 0
        const rawPriority = Number(s.priority)
        const priority = Number.isInteger(rawPriority) && rawPriority >= 1 && rawPriority <= 10 ? rawPriority : 0
        // цитата бывает только у досмотренного: без finishedAt ей не к чему относиться
        const finishedAt = isoOrNull(s.finishedAt)
        // trim: пробельная цитата — та же пустая, поля быть не должно
        const quote = finishedAt ? str(s.quote, MAX_QUOTE).trim() : ''
        return {
          id: str(s.id, 60, 'sh' + i),
          title: str(s.title, MAX_TITLE, 'Без названия'),
          // встроенный вид или своя категория текстом; пусто/мусор → «фильм»
          kind: (SHOW_KINDS as string[]).includes(s.kind as string) ? (s.kind as string) : str(s.kind, MAX_SHOW_KIND) || 'film',
          color: color(s.color, i + 9),
          season: showNumber(s.season),
          episode: showNumber(s.episode),
          minute: showNumber(s.minute),
          link: safeUrl(s.link, MAX_VIDEO_URL),
          ...(safeUrl(s.cover, MAX_VIDEO_URL) ? { cover: safeUrl(s.cover, MAX_VIDEO_URL) } : null),
          rating,
          priority,
          // поле только когда осмысленно — как pinned у кнопок трекера
          ...(s.dropped === true ? { dropped: true as const } : null),
          ...(finishedAt ? { finishedAt } : null),
          ...(quote ? { quote } : null),
          startedAt,
          // документы до этой правки поля не знают — свежесть = дате добавления
          updatedAt: iso(s.updatedAt, startedAt),
        }
      })
    : []

  const DONE_KINDS = new Set(['book', 'course', 'video', 'show'])
  const done: LibDone[] = Array.isArray(l.done)
    ? l.done.slice(0, MAX_LIB_DONE).map((raw, i) => {
        const d = obj(raw)
        return {
          id: str(d.id, 60, 'ld' + i),
          kind: (DONE_KINDS.has(d.kind as string) ? d.kind : 'book') as LibDone['kind'],
          title: str(d.title, MAX_TITLE, '—'),
          byline: str(d.byline, MAX_BYLINE),
          color: color(d.color, i),
          startedAt: iso(d.startedAt, nowIso),
          finishedAt: iso(d.finishedAt, nowIso),
          quote: str(d.quote, MAX_QUOTE),
        }
      })
    : []

  // Категории — отдельный список, но записи главнее: используемая категория
  // обязана в нём быть, иначе чип пропал бы у существующего фильма. Поэтому
  // сначала то, что занято записями, затем остальное — и уже потом обрезка.
  const declared = Array.isArray(l.showKinds)
    ? l.showKinds.map((k) => str(k, MAX_SHOW_KIND)).filter(Boolean)
    : []
  const used = new Set(shows.map((s) => s.kind))
  const showKinds: string[] = []
  for (const k of [...declared.filter((k) => used.has(k)), ...shows.map((s) => s.kind), ...declared]) {
    if (!showKinds.includes(k)) showKinds.push(k)
  }

  return { books, courses, videos, shows, done, showKinds: showKinds.slice(0, MAX_SHOW_KINDS) }
}

export function normIdeas(x: unknown, nowIso: string): Idea[] {
  if (!Array.isArray(x)) return []
  return x.slice(0, MAX_IDEAS).map((raw, i) => {
    const it = obj(raw)
    const links: IdeaLink[] = Array.isArray(it.links)
      ? it.links
          .slice(0, MAX_IDEA_LINKS)
          .map((rawL, j) => {
            const l = obj(rawL)
            return {
              id: str(l.id, 60, 'il' + j),
              url: safeUrl(l.url, MAX_VIDEO_URL),
              label: str(l.label, MAX_IDEA_LINK_LABEL),
            }
          })
          .filter((l) => l.url)
      : []
    const images: string[] = Array.isArray(it.images)
      ? it.images
          .slice(0, MAX_IDEA_IMAGES)
          .map((raw2) => safeUrl(raw2, MAX_VIDEO_URL))
          .filter(Boolean)
      : []
    const checklist: IdeaCheck[] = Array.isArray(it.checklist)
      ? it.checklist
          .slice(0, MAX_IDEA_CHECKS)
          .map((rawC, j) => {
            const c = obj(rawC)
            return { id: str(c.id, 60, 'ic' + j), text: str(c.text, MAX_IDEA_CHECK_TEXT), done: !!c.done }
          })
          .filter((c) => c.text)
      : []

    return {
      id: str(it.id, 60, 'i' + i),
      title: str(it.title, MAX_IDEA_TITLE, 'Идея'),
      category: str(it.category, MAX_IDEA_CATEGORY, IDEA_CATEGORY_SUGGESTIONS[2]!),
      text: str(it.text, MAX_IDEA_TEXT),
      links,
      images,
      checklist,
      done: !!it.done,
      // поле только когда осмысленно — см. комментарий у Idea.pinned
      ...(it.pinned === true ? { pinned: true as const } : null),
      createdAt: iso(it.createdAt, nowIso),
    }
  })
}

/* ── саморазвитие: роадмап и английский ─────────────────────────────── */

export function emptyStudy(): Study {
  return { roadmap: {}, english: {}, levels: [], startedAt: '' }
}

/** Пустой день — без отметок и заметки — не хранится: normalize остаётся неподвижной точкой */
export function isEmptyStudyDay(d: StudyDay): boolean {
  return !d.grammar && !d.speak && !d.input && !d.note
}

export function normStudy(x: unknown, nowIso: string): Study {
  if (!x || typeof x !== 'object') return emptyStudy()
  const s = obj(x)

  const roadmap: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj(s.roadmap))) {
    // отметка по незнакомой теме — от переименованной или удалённой темы, ей не место в документе
    if (!ROADMAP_IDS.has(k)) continue
    roadmap[k] = iso(v, nowIso)
  }

  const days: [string, StudyDay][] = []
  for (const [k, v] of Object.entries(obj(s.english))) {
    if (!DAY_KEY_RE.test(k)) continue
    const d = obj(v)
    const day: StudyDay = { grammar: !!d.grammar, speak: !!d.speak, input: !!d.input, note: str(d.note, MAX_STUDY_NOTE) }
    if (isEmptyStudyDay(day)) continue
    days.push([k, day])
  }
  const english = Object.fromEntries(days.sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-MAX_STUDY_DAYS))

  const levels: LevelCheck[] = Array.isArray(s.levels)
    ? s.levels.slice(0, MAX_LEVEL_CHECKS).map((raw, i) => {
        const l = obj(raw)
        return {
          id: str(l.id, 60, 'lv' + i),
          d: dayKey(l.d) || nowIso.slice(0, 10),
          test: str(l.test, MAX_LEVEL_TEXT, 'Замер'),
          result: str(l.result, MAX_LEVEL_TEXT),
        }
      })
    : []

  return { roadmap, english, levels, startedAt: dayKey(s.startedAt) }
}
