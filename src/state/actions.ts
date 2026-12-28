import type { MoveTarget } from '../logic/actLayout'
import { uid } from '../logic/uid'
import type { Action, RestoreTarget, RestoreTargets } from './reducer'
import { DEFAULT_REMINDER_INTERVAL_DAYS, showKindFromLabel } from '../constants'
import type {
  Activity,
  Book,
  Category,
  Course,
  Doc,
  Finance,
  Habit,
  HistoryRec,
  LibDone,
  HabitType,
  Idea,
  IdeaCheck,
  IdeaLink,
  LevelCheck,
  MandatoryExpense,
  OneTimeExpense,
  Reminder,
  Sector,
  Show,
  StudyDay,
  TimeEntry,
  Video,
} from '../types'

/**
 * Границы записей времени живут с точностью до минуты: кнопка, нажатая в
 * 6:04:37, писала бы 6:04:37, а ручная правка оперирует «6:04» — и невидимые
 * секунды давали ложные пересечения при редактировании соседних записей.
 */
function minuteStart(backMinutes = 0): number {
  const t = Date.now() - backMinutes * 60_000
  return t - (t % 60_000)
}

/**
 * Создатели действий — единственное место, где берётся текущее время и
 * генерируются идентификаторы. Благодаря этому редьюсер остаётся чистым и
 * полностью проверяемым в тестах.
 */
export const A = {
  replaceDoc: (doc: Doc): Action => ({ type: 'replaceDoc', doc, now: Date.now() }),

  setSphere: (id: string, value: number): Action => ({
    type: 'setSphere',
    id,
    value,
    now: Date.now(),
  }),
  commitSphere: (id: string): Action => ({ type: 'commitSphere', id, now: Date.now() }),
  stepSphere: (id: string, delta: number): Action => ({
    type: 'stepSphere',
    id,
    delta,
    now: Date.now(),
  }),
  addAmount: (id: string, delta: number): Action => ({
    type: 'addAmount',
    id,
    delta,
    now: Date.now(),
  }),
  toggleStep: (id: string, stepId: string): Action => ({
    type: 'toggleStep',
    id,
    stepId,
    now: Date.now(),
  }),
  setSectorCat: (id: string, cat: Category | null): Action => ({
    type: 'setSectorCat',
    id,
    cat,
    now: Date.now(),
  }),
  deleteHistoryEntry: (id: string, historyId: string): Action => ({
    type: 'deleteHistoryEntry',
    id,
    historyId,
    now: Date.now(),
  }),
  setQuickAmounts: (id: string, amounts: number[]): Action => ({
    type: 'setQuickAmounts',
    id,
    amounts,
    now: Date.now(),
  }),
  addSector: (sector: Sector): Action => ({ type: 'addSector', sector, now: Date.now() }),
  removeSector: (id: string): Action => ({ type: 'removeSector', id, now: Date.now() }),
  archiveSector: (id: string): Action => ({
    type: 'archiveSector',
    id,
    archiveId: uid('ar'),
    now: Date.now(),
  }),
  patchDoc: (patch: Partial<Pick<Doc, 'currency' | 'rates' | 'hideWatch' | 'premiumStyle'>>): Action => ({
    type: 'patchDoc',
    patch,
    now: Date.now(),
  }),
  dismissCelebration: (): Action => ({ type: 'dismissCelebration' }),

  /**
   * Нажатие кнопки активности. backMinutes сдвигает момент перехода назад —
   * для случая «пришёл домой, а телефон достал позже»: предыдущий отрезок
   * закроется тем же временем, что и начнётся новый.
   */
  pressAct: (actId: string, backMinutes = 0): Action => ({
    type: 'pressAct',
    actId,
    entryId: uid('e'),
    now: minuteStart(backMinutes),
  }),
  stopTrack: (): Action => ({ type: 'stopTrack', now: minuteStart() }),

  lateSwitch: (): Action => ({ type: 'lateSwitch', now: minuteStart() }),
  saveAct: (act: Activity): Action => ({ type: 'saveAct', act, now: Date.now() }),
  deleteAct: (id: string): Action => ({ type: 'deleteAct', id, now: minuteStart() }),
  toggleActPin: (id: string): Action => ({ type: 'toggleActPin', id, now: Date.now() }),
  moveAct: (id: string, target: MoveTarget, index: number): Action => ({
    type: 'moveAct',
    id,
    target,
    index,
    now: Date.now(),
  }),
  saveEntry: (entry: TimeEntry): Action => ({ type: 'saveEntry', entry, now: Date.now() }),
  deleteEntry: (id: string): Action => ({ type: 'deleteEntry', id, now: Date.now() }),

  toggleHabit: (id: string): Action => ({ type: 'toggleHabit', id, now: Date.now() }),
  breakQuit: (id: string, why: string = ''): Action => ({ type: 'breakQuit', id, why, now: Date.now() }),
  logHabit: (id: string, minutes: number): Action => ({ type: 'logHabit', id, minutes, now: Date.now() }),
  saveHabit: (habit: Habit): Action => ({ type: 'saveHabit', habit, now: Date.now() }),
  deleteHabit: (id: string): Action => ({ type: 'deleteHabit', id, now: Date.now() }),
  newHabit: (type: HabitType, name: string, color: string): Habit => ({
    id: uid('h'),
    type,
    name,
    color,
    done: [],
    record: 0,
    start: new Date().toISOString(),
    best: 0,
    slips: [],
    riskHour: null,
    note: '',
    logs: {},
    createdAt: new Date().toISOString(),
  }),

  saveReminder: (reminder: Reminder): Action => ({ type: 'saveReminder', reminder, now: Date.now() }),
  deleteReminder: (id: string): Action => ({ type: 'deleteReminder', id, now: Date.now() }),
  markReminderDone: (id: string): Action => ({ type: 'markReminderDone', id, now: Date.now() }),
  newReminder: (name: string, intervalDays: number = DEFAULT_REMINDER_INTERVAL_DAYS): Reminder => ({
    id: uid('rm'),
    name,
    intervalDays,
    lastDone: null,
    createdAt: new Date().toISOString(),
  }),

  saveIdea: (idea: Idea): Action => ({ type: 'saveIdea', idea, now: Date.now() }),
  deleteIdea: (id: string): Action => ({ type: 'deleteIdea', id, now: Date.now() }),

  toggleIdeaPin: (id: string): Action => ({ type: 'toggleIdeaPin', id, now: Date.now() }),

  /** scope — id видимых идей в текущем порядке: индекс считается среди них */
  moveIdea: (id: string, index: number, scope: readonly string[]): Action => ({
    type: 'moveIdea',
    id,
    index,
    scope,
    now: Date.now(),
  }),
  remapIdeaCategories: (map: Readonly<Record<string, string>>): Action => ({ type: 'remapIdeaCategories', map, now: Date.now() }),

  newIdea: (title: string, category: string, text: string, links: IdeaLink[], images: string[]): Idea => ({
    id: uid('i'),
    title,
    category,
    text,
    links,
    images,
    checklist: [],
    done: false,
    createdAt: new Date().toISOString(),
  }),
  newIdeaLink: (url: string, label: string): IdeaLink => ({ id: uid('il'), url, label }),
  newIdeaCheck: (text: string): IdeaCheck => ({ id: uid('ic'), text, done: false }),

  patchFinance: (patch: Partial<Finance>): Action => ({ type: 'patchFinance', patch, now: Date.now() }),

  // саморазвитие
  toggleRoadmap: (id: string): Action => ({ type: 'toggleRoadmap', id, now: Date.now() }),
  setStudyDay: (key: string, patch: Partial<StudyDay>): Action => ({ type: 'setStudyDay', key, patch, now: Date.now() }),
  saveLevel: (item: LevelCheck): Action => ({ type: 'saveLevel', item, now: Date.now() }),
  deleteLevel: (id: string): Action => ({ type: 'deleteLevel', id, now: Date.now() }),
  newLevel: (d: string, test: string, result: string): LevelCheck => ({ id: uid('lv'), d, test, result }),
  startPlan: (date: string): Action => ({ type: 'startPlan', date, now: Date.now() }),
  resetModules: (opts: { wheel: boolean; habitsKeep: string[] | null; finance: boolean }): Action => ({
    type: 'resetModules',
    ...opts,
    now: Date.now(),
  }),

  addIncome: (amount: number): Action => ({ type: 'addIncome', amount, now: Date.now() }),
  rollFinanceMonth: (): Action => ({ type: 'rollFinanceMonth', now: Date.now() }),
  saveMandatory: (item: MandatoryExpense): Action => ({ type: 'saveMandatory', item, now: Date.now() }),
  deleteMandatory: (id: string): Action => ({ type: 'deleteMandatory', id, now: Date.now() }),
  saveOneTime: (item: OneTimeExpense): Action => ({ type: 'saveOneTime', item, now: Date.now() }),
  deleteOneTime: (id: string): Action => ({ type: 'deleteOneTime', id, now: Date.now() }),
  payOneTime: (id: string): Action => ({ type: 'payOneTime', id, now: Date.now() }),
  newExpenseId: () => uid('x'),

  saveBook: (book: Book): Action => ({ type: 'saveBook', book, now: Date.now() }),
  saveCourse: (course: Course): Action => ({ type: 'saveCourse', course, now: Date.now() }),
  saveVideo: (video: Video): Action => ({ type: 'saveVideo', video, now: Date.now() }),
  saveShow: (show: Show): Action => ({ type: 'saveShow', show, now: Date.now() }),
  /** обложка ставится отдельно от saveShow: она не правка позиции и не должна
   *  поднимать запись наверх списка — иначе подбор обложек перетасует всю полку */
  setShowCover: (id: string, cover: string): Action => ({ type: 'setShowCover', id, cover, now: Date.now() }),
  /** Переименование из «Навести порядок»: тоже не правка позиции, список не ворошим */
  renameShow: (id: string, title: string): Action => ({ type: 'renameShow', id, title, now: Date.now() }),
  /** Слить дубль: на месте первой записи остаётся собранная из двух, вторая уходит */
  mergeShows: (keep: Show, dropId: string): Action => ({ type: 'mergeShows', keep, dropId, now: Date.now() }),
  toggleSection: (courseId: string, sectionId: string): Action => ({
    type: 'toggleSection',
    courseId,
    sectionId,
    now: Date.now(),
  }),
  addNote: (kind: 'book' | 'course', id: string, text: string): Action => ({
    type: 'addNote',
    kind,
    id,
    note: { d: new Date().toISOString(), text },
    now: Date.now(),
  }),
  finishLibItem: (kind: 'book' | 'course' | 'video', id: string, quote: string): Action => ({
    type: 'finishLibItem',
    kind,
    id,
    doneId: uid('ld'),
    quote,
    now: Date.now(),
  }),

  /**
   * «Смотреть» — своя пара действий: запись не переезжает на полку
   * завершённого, а получает finishedAt и остаётся в списке, сохраняя рейтинг,
   * ссылку и категорию.
   */
  finishShow: (id: string, quote: string): Action => ({ type: 'finishShow', id, quote, now: Date.now() }),
  unfinishShow: (id: string): Action => ({ type: 'unfinishShow', id, now: Date.now() }),

  /** Ручной порядок книг: index — позиция в списке книг */
  moveBook: (id: string, index: number): Action => ({ type: 'moveBook', id, index, now: Date.now() }),
  deleteLibItem: (kind: 'book' | 'course' | 'video' | 'show', id: string): Action => ({
    type: 'deleteLibItem',
    kind,
    id,
    now: Date.now(),
  }),

  /** Категории «Смотреть»: заводятся и живут независимо от записей */
  addShowKind: (name: string, index = Number.MAX_SAFE_INTEGER): Action => ({
    type: 'addShowKind',
    name,
    index,
    now: Date.now(),
  }),
  renameShowKind: (from: string, to: string): Action => ({ type: 'renameShowKind', from, to, now: Date.now() }),
  deleteShowKind: (name: string): Action => ({ type: 'deleteShowKind', name, now: Date.now() }),

  deleteDone: (id: string): Action => ({ type: 'deleteDone', id, now: Date.now() }),

  /**
   * Вернуть завершённое обратно в список.
   *
   * На полке от записи остались только название, подпись и цвет — позиция,
   * ссылка и разделы теряются при завершении, поэтому возвращается «чистая»
   * запись, которую можно заполнить заново. Видео вернуть нельзя: без ссылки
   * от него не осталось ничего, ради чего оно лежало в очереди.
   */
  returnDone: (d: LibDone): Action | null => {
    const now = Date.now()
    if (d.kind === 'book') {
      return { type: 'returnDone', doneId: d.id, target: 'books', item: A.newBook(d.title, d.byline, d.color, 0, 0), now }
    }
    if (d.kind === 'course') {
      return { type: 'returnDone', doneId: d.id, target: 'courses', item: A.newCourse(d.title, d.byline, d.color, []), now }
    }
    if (d.kind === 'show') {
      return {
        type: 'returnDone',
        doneId: d.id,
        target: 'shows',
        item: A.newShow(d.title, showKindFromLabel(d.byline), d.color, ''),
        now,
      }
    }
    return null
  },

  /** Вернуть удалённое на прежнее место — «Отменить» в тосте */
  restore: <K extends RestoreTarget>(target: K, item: RestoreTargets[K], index: number): Action =>
    ({ type: 'restore', target, item, index, now: Date.now() }) as Action,
  restoreHistory: (sectorId: string, item: HistoryRec, index: number): Action => ({
    type: 'restoreHistory',
    sectorId,
    item,
    index,
    now: Date.now(),
  }),
  /**
   * Кнопка трекера возвращается не одна: удаление стёрло «дальше → эта» у
   * соседей и закрыло идущую запись, поэтому обе связи чинятся тем же действием.
   */
  restoreAct: (
    act: Activity,
    index: number,
    relink: readonly string[],
    reopenEntryId: string | null,
  ): Action => ({ type: 'restoreAct', act, index, relink, reopenEntryId, now: Date.now() }),
  newBook: (
    title: string,
    author: string,
    color: string,
    pageTotal: number,
    audioTotal: number,
    audioLink = '',
  ): Book => ({
    id: uid('b'),
    title,
    author,
    color,
    pageCur: 0,
    pageTotal,
    audioCur: 0,
    audioTotal,
    audioLink,
    excerpt: '',
    targetDate: '',
    notes: [],
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }),
  newCourse: (title: string, platform: string, color: string, sections: string[]): Course => ({
    id: uid('c'),
    title,
    platform,
    color,
    pos: '',
    minute: 0,
    sections: sections.map((text, i) => ({ id: uid('cs' + i + '-'), text, done: false })),
    notes: [],
    startedAt: new Date().toISOString(),
  }),
  newVideo: (url: string, title: string, channel: string, thumbnail: string, color: string, note: string): Video => ({
    id: uid('v'),
    url,
    title,
    channel,
    thumbnail,
    color,
    note,
    addedAt: new Date().toISOString(),
  }),
  newShow: (title: string, kind: string, color: string, link: string): Show => ({
    id: uid('sh'),
    title,
    kind,
    color,
    season: 0,
    episode: 0,
    minute: 0,
    link,
    rating: 0,
    priority: 0,
    startedAt: new Date().toISOString(),
    // редьюсер сам штампует актуальный updatedAt при saveShow — это значение
    // на случай если объект где-то прочитают до диспатча
    updatedAt: new Date().toISOString(),
  }),
}
