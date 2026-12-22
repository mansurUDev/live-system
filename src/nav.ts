import type { Tab } from './types'

/**
 * Карта навигации после редизайна.
 *
 * Пять разделов первого уровня. Старые вкладки (колесо, трекер, привычки,
 * финансы, аналитика, архив) не удалены — они во втором слое «Ещё» и
 * открываются оттуда как страницы с кнопкой «назад»; книги, учёба, «Смотреть»
 * и идеи — внутренние вкладки «Библиотеки». Значения Tab у них прежние, чтобы
 * переходы из сводки и сохранённая вкладка продолжали работать.
 */
export type IconName =
  // разделы
  | 'home'
  | 'path'
  | 'english'
  | 'library'
  | 'tools'
  | 'wheel'
  | 'clock'
  | 'habit'
  | 'money'
  | 'chart'
  | 'archive'
  // действия
  | 'back'
  | 'settings'
  | 'check'
  | 'plus'
  | 'chevron'
  | 'chevron-down'
  | 'x'
  | 'trash'
  | 'pencil'
  | 'star'
  | 'star-off'
  | 'copy'
  | 'undo'
  | 'external'
  | 'grip'
  | 'stop'
  | 'late'
  | 'share'
  | 'refresh'
  | 'arrow-down'
  | 'download'
  | 'spinner'
  // состояния и предметы
  | 'flame'
  | 'cloud'
  | 'alert'
  | 'timer'
  | 'book'
  | 'mic'
  | 'headphones'
  | 'lightbulb'
  | 'calendar'
  | 'palette'
  // фазы роадмапа
  | 'blocks'
  | 'globe'
  | 'database'
  | 'server'
  | 'layout'
  | 'sparkles'
  | 'repeat'
  | 'hourglass'
  | 'flag'

export interface NavItem {
  key: Tab
  label: string
  icon: IconName
}

export const PRIMARY: NavItem[] = [
  { key: 'home', label: 'Сегодня', icon: 'home' },
  { key: 'path', label: 'Путь', icon: 'path' },
  { key: 'english', label: 'English', icon: 'english' },
  { key: 'library', label: 'Библиотека', icon: 'library' },
  { key: 'tools', label: 'Ещё', icon: 'tools' },
]

export interface ToolItem extends NavItem {
  /** одна строка о том, зачем раздел */
  blurb: string
}

export const TOOLS: ToolItem[] = [
  { key: 'wheel', label: 'Колесо', icon: 'wheel', blurb: 'Сферы с оценкой и измеримые цели' },
  { key: 'track', label: 'Трекер времени', icon: 'clock', blurb: 'Куда на самом деле уходит день' },
  { key: 'habits', label: 'Привычки', icon: 'habit', blurb: 'Каждый день, «держусь без» и напоминания' },
  { key: 'fin', label: 'Финансы', icon: 'money', blurb: 'Обязательные траты, долги, дневной лимит' },
  { key: 'an', label: 'Аналитика', icon: 'chart', blurb: 'Графики по трекеру и колесу' },
  { key: 'arch', label: 'Архив', icon: 'archive', blurb: 'Завершённые цели с историей' },
]

export const LIBRARY_TABS: { key: Tab; label: string }[] = [
  { key: 'books', label: 'Книги' },
  { key: 'lib', label: 'Учёба' },
  { key: 'watch', label: 'Смотреть' },
  { key: 'ideas', label: 'Идеи' },
]

export const TAB_LABELS: Record<Tab, string> = {
  home: 'Сегодня',
  path: 'Путь',
  english: 'Английский',
  library: 'Библиотека',
  tools: 'Ещё',
  looks: 'Оформление',
  brief: 'Сегодня',
  wheel: 'Колесо',
  track: 'Трекер времени',
  habits: 'Привычки',
  fin: 'Финансы',
  books: 'Книги',
  lib: 'Учёба',
  watch: 'Смотреть',
  ideas: 'Идеи',
  an: 'Аналитика',
  arch: 'Архив',
}

const LIBRARY_KEYS: Tab[] = LIBRARY_TABS.map((t) => t.key)
// «Оформление» — страница второго слоя, как разделы, но не плитка в их сетке
const TOOL_KEYS: Tab[] = [...TOOLS.map((t) => t.key), 'looks']

/** Какой пункт первого уровня подсвечивать для открытой вкладки */
export function primaryOf(tab: Tab): Tab {
  if (tab === 'brief') return 'home'
  if (LIBRARY_KEYS.includes(tab)) return 'library'
  if (TOOL_KEYS.includes(tab)) return 'tools'
  return tab
}

export function isLibraryTab(tab: Tab): boolean {
  return LIBRARY_KEYS.includes(tab)
}

export function isToolTab(tab: Tab): boolean {
  return TOOL_KEYS.includes(tab)
}

const SUB_KEY = 'sz-library-sub'

/** Последняя открытая полка библиотеки — «Библиотека» открывается на ней */
export function readLibrarySub(): Tab {
  try {
    const v = localStorage.getItem(SUB_KEY) as Tab | null
    return v && LIBRARY_TABS.some((t) => t.key === v) ? v : 'books'
  } catch {
    return 'books'
  }
}

export function writeLibrarySub(tab: Tab): void {
  try {
    localStorage.setItem(SUB_KEY, tab)
  } catch {
    /* без хранилища откроется «Книги» */
  }
}

