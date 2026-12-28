import {
  HOT_MAX,
  MAX_ACTS,
  MAX_ARCHIVE,
  MAX_BOOKS,
  MAX_COURSES,
  MAX_ENTRIES,
  MAX_HABITS,
  MAX_HISTORY,
  IDEA_CATEGORY_FALLBACK,
  MAX_IDEA_CATEGORY,
  MAX_IDEAS,
  MAX_LEVEL_CHECKS,
  MAX_LIB_DONE,
  MAX_MANDATORY,
  MAX_NOTES,
  MAX_ONETIME,
  MAX_REMINDERS,
  MAX_SECTORS,
  MAX_SHOW_KINDS,
  MAX_SHOWS,
  MAX_VIDEOS,
  SHOW_KINDS,
} from '../constants'
import { moveActTo, type MoveTarget } from '../logic/actLayout'
import { convert, money } from '../logic/currency'
import { rollMonth } from '../logic/finance'
import { resetQuit, toggleToday } from '../logic/habits'
import { moveIdeaTo, toggleIdeaPin } from '../logic/ideaOrder'
import { moveTo } from '../logic/listOrder'
import { mergeDoc } from '../logic/merge'
import { kindLabel, pct, summary } from '../logic/pct'
import { markDone } from '../logic/reminders'
import { prevEnded, runningEntry } from '../logic/segs'
import { isEmptyStudyDay } from '../logic/normalizeModules'
import { withTodaySnapshot } from '../logic/snapshot'
import { localDateKey, monthKeyOf, num } from '../logic/time'
import { uid } from '../logic/uid'
import type {
  Activity,
  ArchiveRec,
  Book,
  Category,
  Course,
  CurrencyCode,
  Doc,
  Finance,
  Habit,
  HistoryRec,
  Idea,
  LevelCheck,
  LibDone,
  LibNote,
  MandatoryExpense,
  OneTimeExpense,
  Reminder,
  Sector,
  Show,
  StudyDay,
  TimeEntry,
  Video,
} from '../types'

export interface AppState {
  doc: Doc
  /** цель, только что взявшая 100% — показывается поздравление */
  celebratingId: string | null
}

/** Списки, куда можно вернуть удалённое; значение — тип записи списка */
export interface RestoreTargets {
  habits: Habit
  reminders: Reminder
  ideas: Idea
  entries: TimeEntry
  sectors: Sector
  mandatory: MandatoryExpense
  oneTime: OneTimeExpense
  books: Book
  courses: Course
  videos: Video
  shows: Show
  done: LibDone
}

export type RestoreTarget = keyof RestoreTargets

/** Пара «куда» и «что» согласована: в habits нельзя вернуть книгу */
type RestorePayload = { [K in RestoreTarget]: { target: K; item: RestoreTargets[K] } }[RestoreTarget]

export type Action =
  | { type: 'replaceDoc'; doc: Doc; now: number }
  /**
   * Объединение с облаком. Слияние идёт действием, а не готовым документом из
   * хука: правка, сделанная человеком пока летел запрос, обязана попасть в
   * результат, а редьюсер — единственное место, где видно по-настоящему
   * актуальное состояние.
   */
  | { type: 'mergeCloud'; base: Doc; cloud: Doc; now: number }
  | { type: 'ensureSnapshot'; now: number }
  /** живое перетаскивание ползунка — без записи в историю */
  | { type: 'setSphere'; id: string; value: number; now: number }
  /** отпускание ползунка — фиксирует оценку в истории */
  | { type: 'commitSphere'; id: string; now: number }
  | { type: 'stepSphere'; id: string; delta: number; now: number }
  | { type: 'addAmount'; id: string; delta: number; now: number }
  | { type: 'toggleStep'; id: string; stepId: string; now: number }
  | { type: 'setSectorCat'; id: string; cat: Category | null; now: number }
  | { type: 'deleteHistoryEntry'; id: string; historyId: string; now: number }
  | { type: 'setQuickAmounts'; id: string; amounts: number[]; now: number }
  | { type: 'addSector'; sector: Sector; now: number }
  | { type: 'removeSector'; id: string; now: number }
  | { type: 'archiveSector'; id: string; archiveId: string; now: number }
  | { type: 'patchDoc'; patch: Partial<Pick<Doc, 'currency' | 'rates' | 'hideWatch' | 'premiumStyle'>>; now: number }
  | { type: 'dismissCelebration' }
  | { type: 'pressAct'; actId: string; entryId: string; now: number }
  | { type: 'stopTrack'; now: number }
  /**
   * «Задержался»: нажал следующую кнопку раньше времени (ушёл «Домой», а
   * директор ещё задержал), и текущий статус на самом деле не начинался.
   * Прошедшее время идущей записи переезжает в ту, что шла перед ней, а
   * идущая стартует заново с этого момента.
   */
  | { type: 'lateSwitch'; now: number }
  | { type: 'saveAct'; act: Activity; now: number }
  | { type: 'deleteAct'; id: string; now: number }
  | { type: 'toggleActPin'; id: string; now: number }
  | { type: 'moveAct'; id: string; target: MoveTarget; index: number; now: number }
  | { type: 'saveEntry'; entry: TimeEntry; now: number }
  | { type: 'deleteEntry'; id: string; now: number }
  // привычки
  | { type: 'toggleHabit'; id: string; now: number }
  | { type: 'breakQuit'; id: string; why: string; now: number }
  | { type: 'logHabit'; id: string; minutes: number; now: number }
  | { type: 'saveHabit'; habit: Habit; now: number }
  | { type: 'deleteHabit'; id: string; now: number }
  // напоминания
  | { type: 'saveReminder'; reminder: Reminder; now: number }
  | { type: 'deleteReminder'; id: string; now: number }
  | { type: 'markReminderDone'; id: string; now: number }
  // идеи
  | { type: 'saveIdea'; idea: Idea; now: number }
  | { type: 'deleteIdea'; id: string; now: number }
  /** приоритет идей задаёт человек: звезда наверх и перетаскивание */
  | { type: 'toggleIdeaPin'; id: string; now: number }
  | { type: 'moveIdea'; id: string; index: number; scope: readonly string[]; now: number }
  /** прежнее название категории → новое; все пары применяются разом */
  | { type: 'remapIdeaCategories'; map: Readonly<Record<string, string>>; now: number }
  // финансы
  | { type: 'patchFinance'; patch: Partial<Finance>; now: number }
  | { type: 'rollFinanceMonth'; now: number }
  /** пришли деньги: и в счёт планки месяца, и в карман */
  | { type: 'addIncome'; amount: number; now: number }
  | { type: 'saveMandatory'; item: MandatoryExpense; now: number }
  | { type: 'deleteMandatory'; id: string; now: number }
  | { type: 'saveOneTime'; item: OneTimeExpense; now: number }
  | { type: 'deleteOneTime'; id: string; now: number }
  | { type: 'payOneTime'; id: string; now: number }
  // библиотека
  | { type: 'saveBook'; book: Book; now: number }
  | { type: 'saveCourse'; course: Course; now: number }
  | { type: 'saveVideo'; video: Video; now: number }
  | { type: 'saveShow'; show: Show; now: number }
  | { type: 'setShowCover'; id: string; cover: string; now: number }
  | { type: 'renameShow'; id: string; title: string; now: number }
  | { type: 'mergeShows'; keep: Show; dropId: string; now: number }
  | { type: 'finishShow'; id: string; quote: string; now: number }
  | { type: 'unfinishShow'; id: string; now: number }
  | { type: 'moveBook'; id: string; index: number; now: number }
  | { type: 'toggleSection'; courseId: string; sectionId: string; now: number }
  | { type: 'addNote'; kind: 'book' | 'course'; id: string; note: LibNote; now: number }
  | {
      type: 'finishLibItem'
      kind: 'book' | 'course' | 'video'
      id: string
      doneId: string
      quote: string
      now: number
    }
  | { type: 'deleteLibItem'; kind: 'book' | 'course' | 'video' | 'show'; id: string; now: number }
  /** категории «Смотреть» живут отдельно от записей */
  | { type: 'addShowKind'; name: string; index: number; now: number }
  | { type: 'renameShowKind'; from: string; to: string; now: number }
  | { type: 'deleteShowKind'; name: string; now: number }
  /** убрать запись с полки завершённого */
  | { type: 'deleteDone'; id: string; now: number }
  // саморазвитие
  /** отметка темы роадмапа: снять — удалить ключ */
  | { type: 'toggleRoadmap'; id: string; now: number }
  /** день английского: патч блоков и заметки; опустевший день удаляется */
  | { type: 'setStudyDay'; key: string; patch: Partial<StudyDay>; now: number }
  | { type: 'saveLevel'; item: LevelCheck; now: number }
  | { type: 'deleteLevel'; id: string; now: number }
  /** старт плана: от этой даты считается неделя */
  | { type: 'startPlan'; date: string; now: number }
  /**
   * Сброс модулей после смены режима жизни. Колесо — сферы, цели и снимки;
   * привычки — все, кроме перечисленных; финансы — планка дохода, суммы на
   * руках и история месяцев. Обязательные и разовые расходы (долги, дни
   * рождения) не трогаются никогда: их сюда даже нельзя передать.
   */
  | { type: 'resetModules'; wheel: boolean; habitsKeep: string[] | null; finance: boolean; now: number }
  /** вернуть завершённое обратно в список: запись собирает креатор действия */
  | ({ type: 'returnDone'; doneId: string; now: number } & RestorePayload)
  // возврат удалённого — «Отменить» в тосте
  | ({ type: 'restore'; index: number; now: number } & RestorePayload)
  | { type: 'restoreHistory'; sectorId: string; item: HistoryRec; index: number; now: number }
  | {
      type: 'restoreAct'
      act: Activity
      index: number
      /** кнопки, у которых удаление стёрло «дальше → эта» */
      relink: readonly string[]
      /** идущая запись, закрытая удалением кнопки */
      reopenEntryId: string | null
      now: number
    }

/**
 * Вставка вернувшейся записи на её прежнее место.
 *
 * Запись с тем же id заменяется на месте — «Отменить» идемпотентно, если
 * удаление уже успело вернуться из облака. Полный список не трогаем вовсе:
 * `save*` в такой ситуации срезают хвост, но там теряется добавляемая запись,
 * а здесь потерялась бы чужая.
 */
function insertAt<T extends { id: string }>(list: T[], item: T, index: number, cap: number): T[] {
  const at = list.findIndex((x) => x.id === item.id)
  if (at >= 0) return list.map((x, i) => (i === at ? item : x))
  if (list.length >= cap) return list
  const copy = [...list]
  copy.splice(Math.max(0, Math.min(index, copy.length)), 0, item)
  return copy
}

function isoAtLeast(now: number, notBefore: string): string {
  const start = new Date(notBefore).getTime()
  const t = Number.isFinite(start) ? Math.max(now, start) : now
  return new Date(t).toISOString()
}

/** Дописывает запись в историю сектора; процент берётся уже после изменения */
function pushHistory(s: Sector, label: string, now: number): Sector {
  const rec: HistoryRec = {
    id: uid('hr'),
    d: new Date(now).toISOString(),
    p: pct(s),
    label,
    ...(s.kind === 'number' ? { v: s.current } : null),
  }
  return { ...s, history: [rec, ...s.history].slice(0, MAX_HISTORY) }
}

function mapSector(doc: Doc, id: string, fn: (s: Sector) => Sector): Doc {
  return { ...doc, sectors: doc.sectors.map((s) => (s.id === id ? fn(s) : s)) }
}

/** Закрывает все незавершённые записи; конец не может оказаться раньше начала */
function closeOpen(entries: TimeEntry[], now: number): TimeEntry[] {
  return entries.map((e) => (e.end ? e : { ...e, end: isoAtLeast(now, e.start) }))
}

function coreReducer(doc: Doc, action: Action): Doc {
  switch (action.type) {
    case 'replaceDoc':
      return action.doc

    case 'mergeCloud':
      return mergeDoc(action.base, doc, action.cloud, action.now)

    case 'ensureSnapshot':
      return doc

    case 'setSphere':
      return mapSector(doc, action.id, (s) =>
        s.kind === 'sphere' ? { ...s, value: action.value } : s,
      )

    case 'commitSphere':
      return mapSector(doc, action.id, (s) =>
        s.kind === 'sphere' ? pushHistory(s, 'оценка ' + s.value + '/10', action.now) : s,
      )

    case 'stepSphere':
      return mapSector(doc, action.id, (s) => {
        if (s.kind !== 'sphere') return s
        const value = Math.max(1, Math.min(10, s.value + action.delta))
        if (value === s.value) return s
        return pushHistory({ ...s, value }, 'оценка ' + value + '/10', action.now)
      })

    case 'addAmount':
      return mapSector(doc, action.id, (s) => {
        if (s.kind !== 'number') return s
        const current = Math.max(0, Math.round((s.current + action.delta) * 100) / 100)
        const sign = action.delta > 0 ? '+' : '−'
        const abs = Math.abs(action.delta)
        const label = s.isMoney
          ? sign + money(abs, s.unit as CurrencyCode) + ' → ' + money(current, s.unit as CurrencyCode)
          : sign + num(abs) + (s.unit ? ' ' + s.unit : '') + ' → ' + num(current)
        return pushHistory({ ...s, current }, label, action.now)
      })

    case 'toggleStep':
      return mapSector(doc, action.id, (s) => {
        if (s.kind !== 'steps') return s
        const target = s.steps.find((t) => t.id === action.stepId)
        if (!target) return s
        const done = !target.done
        const steps = s.steps.map((t) => (t.id === action.stepId ? { ...t, done } : t))
        const label = (done ? '✓ ' : '— ') + target.text.slice(0, 32)
        return pushHistory({ ...s, steps }, label, action.now)
      })

    case 'setSectorCat':
      return mapSector(doc, action.id, (s) => ({ ...s, cat: action.cat }))

    case 'deleteHistoryEntry':
      return mapSector(doc, action.id, (s) => ({
        ...s,
        history: s.history.filter((h) => h.id !== action.historyId),
      }))

    case 'setQuickAmounts':
      return mapSector(doc, action.id, (s) => ({ ...s, quickAmounts: action.amounts }))

    case 'addSector':
      return { ...doc, sectors: [...doc.sectors, action.sector] }

    case 'removeSector':
      return { ...doc, sectors: doc.sectors.filter((s) => s.id !== action.id) }

    case 'patchDoc':
      return { ...doc, ...action.patch }

    case 'archiveSector': {
      const s = doc.sectors.find((x) => x.id === action.id)
      if (!s) return doc
      const rec: ArchiveRec = {
        id: action.archiveId,
        name: s.name,
        color: s.color,
        kindLabel: kindLabel(s.kind),
        startedAt: s.createdAt,
        completedAt: new Date(action.now).toISOString(),
        summary: summary(s),
      }
      return {
        ...doc,
        sectors: doc.sectors.filter((x) => x.id !== action.id),
        archive: [rec, ...doc.archive].slice(0, MAX_ARCHIVE),
      }
    }

    case 'pressAct': {
      const run = runningEntry(doc.entries)
      if (run && run.actId === action.actId) return doc
      const started = new Date(action.now).toISOString()
      const entries = [
        ...closeOpen(doc.entries, action.now),
        { id: action.entryId, actId: action.actId, start: started, end: null },
      ]
      return { ...doc, entries: entries.slice(-MAX_ENTRIES) }
    }

    case 'stopTrack': {
      if (!runningEntry(doc.entries)) return doc
      return { ...doc, entries: closeOpen(doc.entries, action.now) }
    }

    case 'lateSwitch': {
      const run = runningEntry(doc.entries)
      if (!run) return doc
      const prev = prevEnded(doc.entries, run)
      if (!prev) return doc

      const runStart = new Date(run.start).getTime()
      const transferMs = action.now - runStart
      if (transferMs <= 0) return doc

      // конец prev не мог быть позже старта run (иначе они бы пересекались),
      // а прибавка не больше transferMs — значит новый конец не уйдёт за now
      const prevEnd = new Date(prev.end!).getTime()
      const nextPrevEnd = new Date(prevEnd + transferMs).toISOString()
      const startedNow = new Date(action.now).toISOString()

      return {
        ...doc,
        entries: doc.entries.map((e) => {
          if (e.id === prev.id) return { ...e, end: nextPrevEnd }
          if (e.id === run.id) return { ...e, start: startedNow }
          return e
        }),
      }
    }

    case 'saveAct': {
      const exists = doc.acts.some((a) => a.id === action.act.id)
      return {
        ...doc,
        acts: exists
          ? doc.acts.map((a) => (a.id === action.act.id ? action.act : a))
          : [...doc.acts, action.act],
      }
    }

    case 'deleteAct': {
      // Записи не удаляем — в аналитике они станут «прочим»; идущую закрываем.
      const entries = doc.entries.map((e) =>
        e.actId === action.id && !e.end ? { ...e, end: isoAtLeast(action.now, e.start) } : e,
      )
      // ссылки «дальше → удалённая» уходят совсем — ключ удаляется, как pinned при откреплении
      const acts = doc.acts
        .filter((a) => a.id !== action.id)
        .map((a) => {
          if (a.nextId !== action.id) return a
          const copy = { ...a }
          delete copy.nextId
          return copy
        })
      return { ...doc, acts, entries }
    }

    case 'toggleActPin': {
      const act = doc.acts.find((a) => a.id === action.id)
      if (!act) return doc
      if (act.pinned) {
        // поле уходит совсем: normalize всё равно срезал бы pinned:false
        return {
          ...doc,
          acts: doc.acts.map((a) => {
            if (a.id !== action.id) return a
            const copy = { ...a }
            delete copy.pinned
            return copy
          }),
        }
      }
      // девятую не берём: тост показывает контейнер, редьюсер просто не меняет doc
      if (doc.acts.filter((a) => a.pinned).length >= HOT_MAX) return doc
      return { ...doc, acts: doc.acts.map((a) => (a.id === action.id ? { ...a, pinned: true } : a)) }
    }

    case 'moveAct': {
      const res = moveActTo(doc.acts, action.id, action.target, action.index)
      // отказ (переполнение) и no-op не трогают doc: тосты показывает контейнер
      if (!res.ok || res.acts === doc.acts) return doc
      return { ...doc, acts: res.acts }
    }

    case 'saveEntry': {
      const exists = doc.entries.some((e) => e.id === action.entry.id)
      const entries = exists
        ? doc.entries.map((e) => (e.id === action.entry.id ? action.entry : e))
        : [...doc.entries, action.entry]
      entries.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
      return { ...doc, entries: entries.slice(-MAX_ENTRIES) }
    }

    case 'deleteEntry':
      return { ...doc, entries: doc.entries.filter((e) => e.id !== action.id) }

    case 'toggleHabit':
      return {
        ...doc,
        habits: doc.habits.map((h) => (h.id === action.id ? toggleToday(h, action.now) : h)),
      }

    case 'breakQuit':
      return {
        ...doc,
        habits: doc.habits.map((h) => (h.id === action.id ? resetQuit(h, action.now, action.why) : h)),
      }

    case 'logHabit': {
      // отметка замера за сегодня; минуты за пределами суток не пишем
      if (!Number.isFinite(action.minutes) || action.minutes < 0 || action.minutes >= 1440) return doc
      const key = localDateKey(action.now)
      return {
        ...doc,
        habits: doc.habits.map((h) =>
          h.id === action.id ? { ...h, logs: { ...h.logs, [key]: Math.round(action.minutes) } } : h,
        ),
      }
    }

    case 'saveHabit': {
      const exists = doc.habits.some((h) => h.id === action.habit.id)
      return {
        ...doc,
        habits: exists
          ? doc.habits.map((h) => (h.id === action.habit.id ? action.habit : h))
          : [...doc.habits, action.habit].slice(0, MAX_HABITS),
      }
    }

    case 'deleteHabit':
      return { ...doc, habits: doc.habits.filter((h) => h.id !== action.id) }

    case 'saveReminder': {
      const exists = doc.reminders.some((r) => r.id === action.reminder.id)
      return {
        ...doc,
        reminders: exists
          ? doc.reminders.map((r) => (r.id === action.reminder.id ? action.reminder : r))
          : [...doc.reminders, action.reminder].slice(0, MAX_REMINDERS),
      }
    }

    case 'deleteReminder':
      return { ...doc, reminders: doc.reminders.filter((r) => r.id !== action.id) }

    case 'markReminderDone':
      return {
        ...doc,
        reminders: doc.reminders.map((r) => (r.id === action.id ? markDone(r, action.now) : r)),
      }

    case 'saveIdea': {
      const exists = doc.ideas.some((i) => i.id === action.idea.id)
      return {
        ...doc,
        ideas: exists
          ? doc.ideas.map((i) => (i.id === action.idea.id ? action.idea : i))
          : [...doc.ideas, action.idea].slice(0, MAX_IDEAS),
      }
    }

    case 'toggleIdeaPin':
      return { ...doc, ideas: toggleIdeaPin(doc.ideas, action.id) }

    case 'moveIdea':
      return { ...doc, ideas: moveIdeaTo(doc.ideas, action.scope, action.id, action.index) }

    case 'deleteIdea':
      return { ...doc, ideas: doc.ideas.filter((i) => i.id !== action.id) }

    case 'remapIdeaCategories': {
      // Пары применяются к исходным названиям разом, а не по очереди: иначе обмен
      // «А → Б, Б → А» слил бы обе категории в одну. Пустое новое название —
      // «без категории», то есть запасная «Разное».
      const target = (from: string): string | null => {
        if (!Object.hasOwn(action.map, from)) return null
        const to = (action.map[from] ?? '').trim().slice(0, MAX_IDEA_CATEGORY) || IDEA_CATEGORY_FALLBACK
        return to === from ? null : to
      }
      if (!doc.ideas.some((i) => target(i.category) !== null)) return doc
      return { ...doc, ideas: doc.ideas.map((i) => {
        const to = target(i.category)
        return to === null ? i : { ...i, category: to }
      }) }
    }

    case 'patchFinance':
      return { ...doc, fin: { ...doc.fin, ...action.patch } }

    case 'rollFinanceMonth':
      return { ...doc, fin: rollMonth(doc.fin, action.now) }

    /**
     * Поступление: сумма идёт и в «получено за месяц», и в «на руках».
     * Раньше это были два ручных поля, и второе про них забывалось — планка
     * росла, а дневной лимит считался от старого остатка.
     *
     * Месяц переводится прямо здесь, а не только при загрузке: вкладку держат
     * открытой сутками, и деньги, записанные после полуночи первого числа,
     * иначе засчитались бы прошлому месяцу — а тот потом закрылся бы как
     * «планка взята». Такую отметку уже не отменить: в облаке она сливается
     * по «хотя бы у одной стороны» и расходится по всем устройствам.
     *
     * Сумма прибавляется как есть. roundMoney — правило показа (сотни до целых),
     * и округлять им сам баланс значит менять его на величину, которую никто не
     * вводил: 99,6 + 1 давало 101.
     */
    case 'addIncome': {
      const add = action.amount
      if (!Number.isFinite(add) || add <= 0) return doc
      const fin = rollMonth(doc.fin, action.now)
      return { ...doc, fin: { ...fin, got: fin.got + add, onHand: fin.onHand + add } }
    }

    case 'saveMandatory': {
      const list = doc.fin.mandatory
      const exists = list.some((x) => x.id === action.item.id)
      return {
        ...doc,
        fin: {
          ...doc.fin,
          mandatory: exists
            ? list.map((x) => (x.id === action.item.id ? action.item : x))
            : [...list, action.item].slice(0, MAX_MANDATORY),
        },
      }
    }

    case 'deleteMandatory':
      return {
        ...doc,
        fin: { ...doc.fin, mandatory: doc.fin.mandatory.filter((x) => x.id !== action.id) },
      }

    case 'saveOneTime': {
      const list = doc.fin.oneTime
      const exists = list.some((x) => x.id === action.item.id)
      return {
        ...doc,
        fin: {
          ...doc.fin,
          oneTime: exists
            ? list.map((x) => (x.id === action.item.id ? action.item : x))
            : [...list, action.item].slice(0, MAX_ONETIME),
        },
      }
    }

    case 'deleteOneTime':
      return {
        ...doc,
        fin: { ...doc.fin, oneTime: doc.fin.oneTime.filter((x) => x.id !== action.id) },
      }

    case 'payOneTime': {
      const item = doc.fin.oneTime.find((x) => x.id === action.id)
      if (!item) return doc
      // расход в своей валюте, «на руках» — в валюте отображения; вычитаем приведённую сумму,
      // иначе оплаченный доллар вычелся бы из сумовой планки один в один
      const deduct = convert(item.amount, item.currency, doc.currency, doc.rates)
      return {
        ...doc,
        fin: {
          ...doc.fin,
          // «на руках» не бывает отрицательным нигде в приложении (MoneyField запрещает
          // отрицательный ввод) — держим это и здесь, а не тихо роняем ниже нуля
          onHand: Math.max(0, doc.fin.onHand - deduct),
          oneTime: doc.fin.oneTime.filter((x) => x.id !== action.id),
        },
      }
    }

    case 'saveBook': {
      // порядок книг задаёт человек, но правка позиции — это «сейчас читаю»,
      // поэтому книга всплывает наверх; новая тоже встаёт первой
      const book = { ...action.book, updatedAt: new Date(action.now).toISOString() }
      const exists = doc.lib.books.some((b) => b.id === book.id)
      if (!exists && doc.lib.books.length >= MAX_BOOKS) return doc
      return {
        ...doc,
        lib: {
          ...doc.lib,
          books: [book, ...doc.lib.books.filter((b) => b.id !== book.id)],
        },
      }
    }

    case 'moveBook':
      return {
        ...doc,
        lib: { ...doc.lib, books: moveTo(doc.lib.books, doc.lib.books.map((b) => b.id), action.id, action.index) },
      }

    case 'saveCourse': {
      const exists = doc.lib.courses.some((c) => c.id === action.course.id)
      return {
        ...doc,
        lib: {
          ...doc.lib,
          courses: exists
            ? doc.lib.courses.map((c) => (c.id === action.course.id ? action.course : c))
            : [...doc.lib.courses, action.course].slice(0, MAX_COURSES),
        },
      }
    }

    case 'saveVideo': {
      const exists = doc.lib.videos.some((v) => v.id === action.video.id)
      return {
        ...doc,
        lib: {
          ...doc.lib,
          videos: exists
            ? doc.lib.videos.map((v) => (v.id === action.video.id ? action.video : v))
            : [...doc.lib.videos, action.video].slice(0, MAX_VIDEOS),
        },
      }
    }

    case 'setShowCover':
      return {
        ...doc,
        lib: {
          ...doc.lib,
          // updatedAt намеренно не трогаем: обложка — оформление, а не просмотр
          shows: doc.lib.shows.map((s) => (s.id === action.id ? { ...s, cover: action.cover } : s)),
        },
      }

    case 'renameShow':
      return {
        ...doc,
        lib: {
          ...doc.lib,
          // updatedAt не трогаем: исправленная опечатка — не повод всплыть наверх
          shows: doc.lib.shows.map((s) => (s.id === action.id ? { ...s, title: action.title } : s)),
        },
      }

    case 'mergeShows':
      return {
        ...doc,
        lib: {
          ...doc.lib,
          shows: doc.lib.shows
            .filter((s) => s.id !== action.dropId)
            .map((s) => (s.id === action.keep.id ? action.keep : s)),
        },
      }

    case 'saveShow': {
      // штамп на каждое сохранение — и создание, и правку позиции: список
      // «Смотреть» сортируется по нему, свежее обновление всплывает наверх
      const show = { ...action.show, updatedAt: new Date(action.now).toISOString() }
      const exists = doc.lib.shows.some((s) => s.id === show.id)
      // единственное место, где категория рождается из записи: у существующего
      // фильма чип обязан быть, даже если список категорий его не знал
      const showKinds = doc.lib.showKinds.includes(show.kind)
        ? doc.lib.showKinds
        : [...doc.lib.showKinds, show.kind].slice(0, MAX_SHOW_KINDS)
      return {
        ...doc,
        lib: {
          ...doc.lib,
          showKinds,
          shows: exists
            ? doc.lib.shows.map((s) => (s.id === show.id ? show : s))
            : [...doc.lib.shows, show].slice(0, MAX_SHOWS),
        },
      }
    }

    case 'toggleSection':
      return {
        ...doc,
        lib: {
          ...doc.lib,
          courses: doc.lib.courses.map((c) =>
            c.id !== action.courseId
              ? c
              : {
                  ...c,
                  sections: c.sections.map((s) =>
                    s.id === action.sectionId ? { ...s, done: !s.done } : s,
                  ),
                },
          ),
        },
      }

    case 'addNote': {
      const put = <T extends { id: string; notes: LibNote[] }>(list: T[]): T[] =>
        list.map((x) =>
          x.id === action.id ? { ...x, notes: [action.note, ...x.notes].slice(0, MAX_NOTES) } : x,
        )
      if (action.kind === 'course') return { ...doc, lib: { ...doc.lib, courses: put(doc.lib.courses) } }
      // заметка — та же работа с книгой, что и позиция: книга всплывает наверх
      const stamp = new Date(action.now).toISOString()
      const books = put(doc.lib.books).map((b) => (b.id === action.id ? { ...b, updatedAt: stamp } : b))
      const moved = books.find((b) => b.id === action.id)
      return {
        ...doc,
        lib: {
          ...doc.lib,
          books: moved ? [moved, ...books.filter((b) => b.id !== action.id)] : books,
        },
      }
    }

    case 'finishLibItem': {
      const item =
        action.kind === 'book'
          ? doc.lib.books.find((b) => b.id === action.id)
          : action.kind === 'course'
            ? doc.lib.courses.find((c) => c.id === action.id)
            : doc.lib.videos.find((v) => v.id === action.id)
      if (!item) return doc

      const byline =
        action.kind === 'book'
          ? (item as Book).author
          : action.kind === 'course'
            ? (item as Course).platform
            : (item as Video).channel
      // у видео нет startedAt-до-начала — очередь на посмотреть начинается с момента добавления
      const startedAt = action.kind === 'video' ? (item as Video).addedAt : (item as Book | Course).startedAt

      const rec: LibDone = {
        id: action.doneId,
        kind: action.kind,
        title: item.title,
        byline,
        color: item.color,
        startedAt,
        finishedAt: new Date(action.now).toISOString(),
        quote: action.quote,
      }
      return {
        ...doc,
        lib: {
          ...doc.lib,
          books: action.kind === 'book' ? doc.lib.books.filter((b) => b.id !== action.id) : doc.lib.books,
          courses:
            action.kind === 'course' ? doc.lib.courses.filter((c) => c.id !== action.id) : doc.lib.courses,
          videos: action.kind === 'video' ? doc.lib.videos.filter((v) => v.id !== action.id) : doc.lib.videos,
          done: [rec, ...doc.lib.done].slice(0, MAX_LIB_DONE),
        },
      }
    }

    case 'finishShow': {
      // досмотренное остаётся в списке — с рейтингом, ссылкой и категорией,
      // просто уезжает на полку «Просмотрено»
      const stamp = new Date(action.now).toISOString()
      return {
        ...doc,
        lib: {
          ...doc.lib,
          shows: doc.lib.shows.map((s) => {
            if (s.id !== action.id) return s
            // «не хочу смотреть» снимается: досмотренное — это уже не брошенное
            const { dropped: _dropped, quote: _quote, ...rest } = s
            return {
              ...rest,
              finishedAt: stamp,
              updatedAt: stamp,
              ...(action.quote ? { quote: action.quote } : null),
            }
          }),
        },
      }
    }

    case 'unfinishShow': {
      const stamp = new Date(action.now).toISOString()
      return {
        ...doc,
        lib: {
          ...doc.lib,
          shows: doc.lib.shows.map((s) => {
            if (s.id !== action.id) return s
            // цитата — впечатление на момент завершения; вернули в очередь — она ни к чему
            const { finishedAt: _finishedAt, quote: _quote, ...rest } = s
            return { ...rest, updatedAt: stamp }
          }),
        },
      }
    }

    case 'addShowKind': {
      if (doc.lib.showKinds.includes(action.name)) return doc
      if (doc.lib.showKinds.length >= MAX_SHOW_KINDS) return doc
      const kinds = [...doc.lib.showKinds]
      kinds.splice(Math.max(0, Math.min(action.index, kinds.length)), 0, action.name)
      return { ...doc, lib: { ...doc.lib, showKinds: kinds } }
    }

    case 'renameShowKind': {
      // встроенные виды переименовать нельзя: их подписи знает showKindLabel,
      // и переименование сломало бы соответствие id и человеческого названия
      if ((SHOW_KINDS as readonly string[]).includes(action.from)) return doc
      if (!doc.lib.showKinds.includes(action.from) || !action.to) return doc
      // если такая категория уже есть — это слияние: записи переезжают, дубля нет
      const kinds = doc.lib.showKinds
        .map((k) => (k === action.from ? action.to : k))
        .filter((k, i, all) => all.indexOf(k) === i)
      return {
        ...doc,
        lib: {
          ...doc.lib,
          showKinds: kinds,
          shows: doc.lib.shows.map((s) => (s.kind === action.from ? { ...s, kind: action.to } : s)),
        },
      }
    }

    case 'deleteShowKind': {
      // занятую категорию не убираем: чип пропал бы у существующих записей —
      // ровно то, от чего ушли, сделав категории отдельными данными
      if (doc.lib.shows.some((s) => s.kind === action.name)) return doc
      return { ...doc, lib: { ...doc.lib, showKinds: doc.lib.showKinds.filter((k) => k !== action.name) } }
    }

    case 'deleteDone':
      return { ...doc, lib: { ...doc.lib, done: doc.lib.done.filter((d) => d.id !== action.id) } }

    case 'returnDone': {
      // одним действием: с полки убрали, в список вернули — иначе между двумя
      // диспатчами запись повисла бы нигде и уехала бы такой в облако
      const lib = { ...doc.lib, done: doc.lib.done.filter((d) => d.id !== action.doneId) }
      switch (action.target) {
        case 'books':
          // возврат с полки — событие «сейчас»: книга встаёт первой
          return { ...doc, lib: { ...lib, books: [action.item, ...lib.books].slice(0, MAX_BOOKS) } }
        case 'courses':
          return { ...doc, lib: { ...lib, courses: [...lib.courses, action.item].slice(0, MAX_COURSES) } }
        case 'videos':
          return { ...doc, lib: { ...lib, videos: [...lib.videos, action.item].slice(0, MAX_VIDEOS) } }
        case 'shows':
          return { ...doc, lib: { ...lib, shows: [...lib.shows, action.item].slice(0, MAX_SHOWS) } }
        default:
          return doc
      }
    }

    case 'restore': {
      const t = action
      switch (t.target) {
        case 'habits':
          return { ...doc, habits: insertAt(doc.habits, t.item, action.index, MAX_HABITS) }
        case 'reminders':
          return { ...doc, reminders: insertAt(doc.reminders, t.item, action.index, MAX_REMINDERS) }
        case 'ideas':
          return { ...doc, ideas: insertAt(doc.ideas, t.item, action.index, MAX_IDEAS) }
        case 'sectors':
          return { ...doc, sectors: insertAt(doc.sectors, t.item, action.index, MAX_SECTORS) }
        case 'entries': {
          // за время тоста могли запустить другую активность: вторая идущая
          // запись невозможна, поэтому возвращаемую закрываем началом следующей
          const running = runningEntry(doc.entries)
          let item = t.item
          if (!item.end && running) {
            const next = [...doc.entries]
              .filter((e) => e.start > t.item.start)
              .sort((a, b) => (a.start < b.start ? -1 : 1))[0]
            item = { ...item, end: next ? next.start : isoAtLeast(action.now, item.start) }
          }
          const entries = insertAt(doc.entries, item, action.index, MAX_ENTRIES)
          if (entries === doc.entries) return doc
          const sorted = [...entries].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
          return { ...doc, entries: sorted.slice(-MAX_ENTRIES) }
        }
        case 'mandatory':
          return {
            ...doc,
            fin: { ...doc.fin, mandatory: insertAt(doc.fin.mandatory, t.item, action.index, MAX_MANDATORY) },
          }
        case 'oneTime':
          return {
            ...doc,
            fin: { ...doc.fin, oneTime: insertAt(doc.fin.oneTime, t.item, action.index, MAX_ONETIME) },
          }
        case 'books':
          return { ...doc, lib: { ...doc.lib, books: insertAt(doc.lib.books, t.item, action.index, MAX_BOOKS) } }
        case 'courses':
          return { ...doc, lib: { ...doc.lib, courses: insertAt(doc.lib.courses, t.item, action.index, MAX_COURSES) } }
        case 'videos':
          return { ...doc, lib: { ...doc.lib, videos: insertAt(doc.lib.videos, t.item, action.index, MAX_VIDEOS) } }
        case 'shows':
          // без штампа updatedAt, в отличие от saveShow: возврат — не обновление,
          // и запись не должна всплывать наверх очереди «Смотреть»
          return { ...doc, lib: { ...doc.lib, shows: insertAt(doc.lib.shows, t.item, action.index, MAX_SHOWS) } }
        case 'done':
          return { ...doc, lib: { ...doc.lib, done: insertAt(doc.lib.done, t.item, action.index, MAX_LIB_DONE) } }
      }
      return doc
    }

    case 'restoreHistory':
      return {
        ...doc,
        sectors: doc.sectors.map((s) =>
          s.id === action.sectorId
            ? { ...s, history: insertAt(s.history, action.item, action.index, MAX_HISTORY) }
            : s,
        ),
      }

    case 'restoreAct': {
      if (doc.acts.some((a) => a.id === action.act.id) || doc.acts.length >= MAX_ACTS) return doc
      const act = { ...action.act }
      // за время тоста горячий ряд мог заполниться, а «дальше» — указывать в никуда
      if (act.pinned && doc.acts.filter((a) => a.pinned).length >= HOT_MAX) delete act.pinned
      if (act.nextId && !doc.acts.some((a) => a.id === act.nextId)) delete act.nextId

      const acts = [...doc.acts]
      acts.splice(Math.max(0, Math.min(action.index, acts.length)), 0, act)
      // цепочку возвращаем только тем, кому её с тех пор не переназначили
      const relinked = acts.map((a) =>
        action.relink.includes(a.id) && !a.nextId ? { ...a, nextId: act.id } : a,
      )
      const entries =
        action.reopenEntryId && !runningEntry(doc.entries)
          ? doc.entries.map((e) => (e.id === action.reopenEntryId ? { ...e, end: null } : e))
          : doc.entries
      return { ...doc, acts: relinked, entries }
    }

    case 'deleteLibItem':
      return {
        ...doc,
        lib: {
          ...doc.lib,
          books: action.kind === 'book' ? doc.lib.books.filter((b) => b.id !== action.id) : doc.lib.books,
          courses:
            action.kind === 'course' ? doc.lib.courses.filter((c) => c.id !== action.id) : doc.lib.courses,
          videos: action.kind === 'video' ? doc.lib.videos.filter((v) => v.id !== action.id) : doc.lib.videos,
          shows: action.kind === 'show' ? doc.lib.shows.filter((s) => s.id !== action.id) : doc.lib.shows,
        },
      }

    case 'toggleRoadmap': {
      const roadmap = { ...doc.study.roadmap }
      if (roadmap[action.id]) delete roadmap[action.id]
      else roadmap[action.id] = new Date(action.now).toISOString()
      return { ...doc, study: { ...doc.study, roadmap } }
    }

    case 'setStudyDay': {
      const prev = doc.study.english[action.key] ?? { grammar: false, speak: false, input: false, note: '' }
      const day: StudyDay = { ...prev, ...action.patch }
      const english = { ...doc.study.english }
      if (isEmptyStudyDay(day)) delete english[action.key]
      else english[action.key] = day
      return { ...doc, study: { ...doc.study, english } }
    }

    case 'saveLevel': {
      const levels = doc.study.levels.some((l) => l.id === action.item.id)
        ? doc.study.levels.map((l) => (l.id === action.item.id ? action.item : l))
        : [action.item, ...doc.study.levels].slice(0, MAX_LEVEL_CHECKS)
      return { ...doc, study: { ...doc.study, levels } }
    }

    case 'deleteLevel':
      return { ...doc, study: { ...doc.study, levels: doc.study.levels.filter((l) => l.id !== action.id) } }

    case 'startPlan':
      return { ...doc, study: { ...doc.study, startedAt: action.date } }

    case 'resetModules': {
      let next = doc
      if (action.wheel) next = { ...next, sectors: [], snapshots: {} }
      if (action.habitsKeep) {
        const keep = new Set(action.habitsKeep)
        next = { ...next, habits: next.habits.filter((h) => keep.has(h.id)) }
      }
      if (action.finance) {
        next = {
          ...next,
          fin: {
            ...next.fin,
            goal: 0,
            got: 0,
            monthKey: monthKeyOf(action.now),
            hist: {},
            onHand: 0,
            cushion: 0,
            nextIncome: '',
          },
        }
      }
      return next
    }

    case 'dismissCelebration':
      return doc
  }
}

/** Действия, после которых у затронутой цели проверяется взятие 100% */
function celebrationTarget(action: Action): string | null {
  switch (action.type) {
    case 'addAmount':
    case 'toggleStep':
      return action.id
    default:
      return null
  }
}

/**
 * Досборка документа после каждого действия: снимок дня и переход цели через
 * 100%.
 *
 * Поздравление ловится именно на переходе (было меньше 100 — стало 100), а не по
 * текущему проценту в рендере: иначе конфетти сыпались бы при каждом открытии
 * вкладки и при импорте уже выполненной цели.
 */
function finalize(prev: Doc, next: Doc, action: Action): AppState {
  let doc = next
  let celebratingId: string | null = null

  const targetId = celebrationTarget(action)
  if (targetId) {
    const before = prev.sectors.find((s) => s.id === targetId)
    const after = doc.sectors.find((s) => s.id === targetId)
    if (before && after && after.kind !== 'sphere') {
      const wasDone = pct(before) >= 100
      const isDone = pct(after) >= 100
      if (isDone && !wasDone && !after.celebrated) {
        doc = mapSector(doc, targetId, (s) => ({ ...s, celebrated: true }))
        celebratingId = targetId
      } else if (!isDone && after.celebrated) {
        doc = mapSector(doc, targetId, (s) => ({ ...s, celebrated: false }))
      }
    }
  }

  const now = 'now' in action ? action.now : Date.now()
  doc = { ...doc, snapshots: withTodaySnapshot(doc.snapshots, doc.sectors, now) }
  return { doc, celebratingId }
}

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'dismissCelebration') return { ...state, celebratingId: null }

  const next = coreReducer(state.doc, action)
  const finalized = finalize(state.doc, next, action)

  // Поздравление держится открытым, пока пользователь его не закроет, но исчезает
  // вместе с самим сектором и при замене всего документа.
  let celebratingId = finalized.celebratingId ?? state.celebratingId
  if (action.type === 'replaceDoc' || action.type === 'mergeCloud') celebratingId = null
  if (
    (action.type === 'archiveSector' || action.type === 'removeSector') &&
    celebratingId === action.id
  ) {
    celebratingId = null
  }

  return { doc: finalized.doc, celebratingId }
}

export function initialState(doc: Doc): AppState {
  return { doc, celebratingId: null }
}
