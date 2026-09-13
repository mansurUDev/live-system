import { DAY_MS } from '../constants'
import { ROADMAP, ROADMAP_TOPICS } from '../roadmap'
import { addDays, localDateKey, startOfDay } from './time'
import type { Study, StudyDay } from '../types'

/** Сколько блоков дня закрыто: 0–3 */
export function dayScore(d: StudyDay | undefined): number {
  if (!d) return 0
  return Number(d.grammar) + Number(d.speak) + Number(d.input)
}

/**
 * День засчитан, если закрыто хотя бы два блока из трёх. Один блок — это
 * «открыл учебник», два — уже занятие; требовать все три значило бы рвать
 * серию из-за одного пропущенного подкаста.
 */
export const COUNTED_BLOCKS = 2

export function isCounted(d: StudyDay | undefined): boolean {
  return dayScore(d) >= COUNTED_BLOCKS
}

/**
 * Серия засчитанных дней подряд, считая от сегодня; если сегодня ещё не
 * занимался — от вчера, серия не рвётся до полуночи.
 */
export function englishStreak(english: Record<string, StudyDay>, now: number = Date.now()): { current: number; best: number } {
  let current = 0
  let day = startOfDay(now)
  if (!isCounted(english[localDateKey(day)])) day = addDays(day, -1)
  while (isCounted(english[localDateKey(day)])) {
    current += 1
    day = addDays(day, -1)
  }

  const keys = Object.keys(english)
    .filter((k) => isCounted(english[k]))
    .sort()
  let best = 0
  let run = 0
  let prev: number | null = null
  for (const k of keys) {
    const t = new Date(k + 'T00:00:00').getTime()
    run = prev !== null && Math.round((t - prev) / DAY_MS) === 1 ? run + 1 : 1
    prev = t
    if (run > best) best = run
  }
  return { current, best: Math.max(best, current) }
}

/** Всего засчитанных дней */
export function countedDays(english: Record<string, StudyDay>): number {
  return Object.values(english).filter(isCounted).length
}

export interface DayCell {
  key: string
  score: number
  /** день ещё не наступил — рисуется пустым без рамки */
  future: boolean
  today: boolean
}

/** Последние семь дней, слева старые */
export function weekCells(english: Record<string, StudyDay>, now: number = Date.now()): DayCell[] {
  const today = startOfDay(now)
  const out: DayCell[] = []
  for (let i = 6; i >= 0; i--) {
    const t = addDays(today, -i)
    const key = localDateKey(t)
    out.push({ key, score: dayScore(english[key]), future: false, today: i === 0 })
  }
  return out
}

/**
 * Календарь занятий: `weeks` недель по семь дней, недели с понедельника,
 * последняя — текущая (её будущие дни помечены).
 */
export function calendarWeeks(english: Record<string, StudyDay>, now: number = Date.now(), weeks = 12): DayCell[][] {
  const today = startOfDay(now)
  const dow = (new Date(today).getDay() + 6) % 7 // 0 = понедельник
  const monday = addDays(today, -dow)
  const out: DayCell[][] = []
  for (let w = weeks - 1; w >= 0; w--) {
    const week: DayCell[] = []
    for (let d = 0; d < 7; d++) {
      const t = addDays(monday, -w * 7 + d)
      const key = localDateKey(t)
      week.push({ key, score: dayScore(english[key]), future: t > today, today: t === today })
    }
    out.push(week)
  }
  return out
}

/** Год от старта плана — цель B2 */
export function targetDateKey(startedAt: string): string {
  const start = new Date(startedAt + 'T00:00:00').getTime()
  if (!Number.isFinite(start)) return ''
  return localDateKey(addDays(start, 365))
}

export interface RoadmapProgress {
  done: number
  total: number
  byPhase: Record<string, { done: number; total: number }>
}

export function roadmapProgress(done: Record<string, string>): RoadmapProgress {
  const byPhase: Record<string, { done: number; total: number }> = {}
  for (const p of ROADMAP) byPhase[p.id] = { done: 0, total: 0 }
  let n = 0
  for (const t of ROADMAP_TOPICS) {
    const b = byPhase[t.phase]!
    b.total += 1
    if (done[t.id]) {
      b.done += 1
      n += 1
    }
  }
  return { done: n, total: ROADMAP_TOPICS.length, byPhase }
}

/** Тема отмечена за последние сутки — для «сегодня изучено N» */
export function doneSince(study: Study, sinceMs: number): number {
  return Object.values(study.roadmap).filter((iso) => new Date(iso).getTime() >= sinceMs).length
}
