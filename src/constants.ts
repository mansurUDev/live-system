import type { Category, CurrencyCode } from './types'

export const LS_KEY = 'sistema-zhizni-v1'
export const BACKUP_KEY = 'sistema-zhizni-v1-backup'

/** Палитра секторов и кнопок-активностей */
export const PAL = [
  '#22d3ee',
  '#34d399',
  '#a78bfa',
  '#f472b6',
  '#fbbf24',
  '#60a5fa',
  '#2dd4bf',
  '#fb923c',
  '#f87171',
  '#e2e8f0',
] as const

export const CATS: Record<Category, { label: string; color: string }> = {
  work: { label: 'Работа', color: '#22d3ee' },
  health: { label: 'Здоровье', color: '#34d399' },
  rest: { label: 'Отдых', color: '#a78bfa' },
  byt: { label: 'Быт', color: '#fbbf24' },
  sleep: { label: 'Сон', color: '#818cf8' },
}

export const CAT_KEYS = Object.keys(CATS) as Category[]

/** Псевдокатегория для записей без категории и по удалённым кнопкам */
export const OTHER = { label: 'Прочее', color: '#64748b' }

export const DELETED_ACT = { name: '(удалённая)', color: '#64748b' }

export const MAX_SECTORS = 16
export const MAX_ACTS = 40
/** Лимит кнопок в горячем ряду трекера */
export const HOT_MAX = 8
export const MAX_STEPS = 40
export const MAX_ENTRIES = 4000
export const MAX_ARCHIVE = 300
export const MAX_HISTORY = 80
export const MAX_SNAPSHOT_DAYS = 180

export const MAX_NAME = 60
export const MAX_ACT_NAME = 40
export const MAX_STEP_TEXT = 90
export const MAX_UNIT = 14

export const MAX_HABITS = 30
export const MAX_HABIT_NAME = 50
/** заметка со ссылкой длиннее названия: один адрес уже съедает полсотни символов */
export const MAX_HABIT_NOTE = 300
/** сколько отметок хранит привычка — с запасом больше года */
export const MAX_HABIT_DAYS = 500
/** журнал срывов: хватает увидеть закономерность, не превращаясь в архив */
export const MAX_SLIPS = 100
export const MAX_SLIP_WHY = 120
/** за сколько часов до часа риска брифинг начинает предупреждать */
export const RISK_WARN_HOURS = 2

export const MAX_REMINDERS = 20
export const MAX_REMINDER_NAME = 60
export const MIN_REMINDER_INTERVAL_DAYS = 1
export const MAX_REMINDER_INTERVAL_DAYS = 3650
/** раз в месяц — обычный ритм для «поддерживать в актуальном виде», а не «сделать один раз» */
export const DEFAULT_REMINDER_INTERVAL_DAYS = 30

export const MAX_MANDATORY = 40
export const MAX_ONETIME = 60
export const MAX_EXPENSE_NAME = 60

export const MAX_BOOKS = 30
export const MAX_COURSES = 30
/** очередь на посмотреть, а не активный список — с запасом */
export const MAX_VIDEOS = 40
export const MAX_VIDEO_URL = 500
export const MAX_VIDEO_NOTE = 200
export const MAX_LIB_DONE = 100
export const MAX_SECTIONS = 40
export const MAX_NOTES = 40
export const MAX_NOTE_TEXT = 400
export const MAX_TITLE = 80
export const MAX_BYLINE = 60
export const MAX_EXCERPT = 400
export const MAX_QUOTE = 300

export const MAX_SHOWS = 100
/** длина своей категории в «Смотреть» — как категория идеи */
export const MAX_SHOW_KIND = 24
/** сколько категорий помещается в ряд чипов, не превращая его в простыню */
export const MAX_SHOW_KINDS = 20
/** для сериала/аниме/мультфильма — с большим запасом на нестандартную нумерацию */
export const MAX_SHOW_NUMBER = 99999

export const SHOW_KIND_LABELS: Record<'film' | 'series' | 'dorama' | 'anime' | 'cartoon' | 'documentary', string> = {
  film: 'Фильм',
  series: 'Сериал',
  dorama: 'Дорама',
  anime: 'Аниме',
  cartoon: 'Мультфильм',
  documentary: 'Документальный',
}
export const SHOW_KINDS = Object.keys(SHOW_KIND_LABELS) as (keyof typeof SHOW_KIND_LABELS)[]

/** Подпись категории «Смотреть»: у встроенных видов — из словаря, своя строка — как есть */
export function showKindLabel(kind: string): string {
  return (SHOW_KIND_LABELS as Record<string, string>)[kind] ?? kind
}

/**
 * Обратно из подписи в категорию — для возврата с полки «Просмотрено»:
 * там хранится только человекочитаемая метка, а своя категория и была строкой.
 */
export function showKindFromLabel(label: string): string {
  const found = SHOW_KINDS.find((k) => SHOW_KIND_LABELS[k] === label)
  return found ?? label
}

/** замеры уровня английского — раз в квартал с большим запасом */
export const MAX_LEVEL_CHECKS = 60
export const MAX_LEVEL_TEXT = 60
/** заметка дня английского: одна мысль */
export const MAX_STUDY_NOTE = 200
/** дней английского в документе — два с лишним года */
export const MAX_STUDY_DAYS = 800

export const MAX_IDEAS = 100
export const MAX_IDEA_TITLE = 80
export const MAX_IDEA_CATEGORY = 24
export const MAX_IDEA_TEXT = 4000
export const MAX_IDEA_LINKS = 10
export const MAX_IDEA_LINK_LABEL = 80
export const MAX_IDEA_IMAGES = 6
/** Пункт вроде «купить ESP32 — 60 тыс сум, OLX (или AliExpress)» влезает с запасом */
export const MAX_IDEA_CHECKS = 20
export const MAX_IDEA_CHECK_TEXT = 120
export const IDEA_CATEGORY_SUGGESTIONS = ['Ардуино', 'Кулинария', 'Разное']
/** Куда попадает идея без категории и идеи удалённой категории */
export const IDEA_CATEGORY_FALLBACK = IDEA_CATEGORY_SUGGESTIONS[2]!

/** number-цель: сумма быстрого добавления по умолчанию — сегодняшнее фиксированное +10/+50 */
export const DEFAULT_QUICK_AMOUNTS = [10, 50]
export const MAX_QUICK_AMOUNTS = 6
export const MAX_QUICK_AMOUNT_VALUE = 1_000_000

export interface CurrencyDef {
  code: CurrencyCode
  label: string
  symbol: string
}

export const CURRENCIES: CurrencyDef[] = [
  { code: 'UZS', label: 'Узбекский сум', symbol: 'сум' },
  { code: 'USD', label: 'Доллар США', symbol: '$' },
  { code: 'EUR', label: 'Евро', symbol: '€' },
  { code: 'RUB', label: 'Российский рубль', symbol: '₽' },
]

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as CurrencyCode[]

/** Валюта документов, у которых её ещё не выбрали — нейтральный дефолт до похода в настройки */
export const DEFAULT_CURRENCY: CurrencyCode = 'UZS'

export const MAX_RATE = 1e9

export interface PremiumStyle {
  id: string
  label: string
  /** основной цвет: начало градиента, свечение и подсветка чипов полок */
  a: string
  /** второй цвет градиента */
  b: string
}

/**
 * Обводка карточек «в первую очередь» — градиентная рамка вместо значка.
 * Вкус дело личное, поэтому не один стиль, а выбор в настройках.
 */
export const PREMIUM_STYLES: PremiumStyle[] = [
  { id: 'royal', label: 'Фиолет', a: '#a855f7', b: '#6366f1' },
  { id: 'gold', label: 'Золото', a: '#f5d76e', b: '#d97706' },
  { id: 'aurora', label: 'Аврора', a: '#22d3ee', b: '#a78bfa' },
  { id: 'sunset', label: 'Закат', a: '#fb923c', b: '#f472b6' },
  { id: 'emerald', label: 'Изумруд', a: '#34d399', b: '#22d3ee' },
  { id: 'ice', label: 'Лёд', a: '#e2e8f0', b: '#60a5fa' },
]

export const PREMIUM_IDS = PREMIUM_STYLES.map((s) => s.id)

export const DEFAULT_PREMIUM = 'royal'

/** Стиль по id; неизвестный id — дефолтный, а не пустая рамка */
export function premiumStyle(id: string): PremiumStyle {
  return PREMIUM_STYLES.find((s) => s.id === id) ?? PREMIUM_STYLES[0]!
}

/** Ключ, под которым лежит код доступа текущей сессии */
export const CODE_KEY = 'sistema-zhizni-code'

/** Ключ последней открытой вкладки — перезагрузка возвращает туда же */
export const TAB_KEY = 'sistema-zhizni-tab'

/** Сдвиги для быстрой отметки задним числом, минуты */
export const BACKDATE_OFFSETS = [5, 15, 30]

/** Подсказка срабатывает, если на связанную категорию за неделю потрачено меньше */
export const HINT_THRESHOLD_MS = 30 * 60 * 1000

/** Окно, по которому считается темп числовой цели */
export const FORECAST_WINDOW_DAYS = 14

/** Горизонт графика «Динамика сфер» */
export const SPHERE_CHART_DAYS = 30

export const DAY_MS = 86400000

/** Предел размера импортируемого файла */
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024

export const HEX_RE = /^#[0-9a-fA-F]{6}$/
