import { useSyncExternalStore } from 'react'
import { glass, ios, iosDark } from './looks/apple'
import { brutal, clay, code } from './looks/bold'
import { contrast, midnight, mint, paper } from './looks/classic'
import { aurora, fluent } from './looks/night'
import { crypto, crystal, forest, green, luxury, ocean, orange, red, tiffany, yellow } from './looks/accent'
import { BASE_VARS, type Look } from './looks/types'

export type { Look } from './looks/types'

/**
 * Оформление и размер текста.
 *
 * Хранится в localStorage устройства, а не в документе: тема нужна ещё до
 * входа, а на телефоне и на мониторе 27″ удобны разные размеры текста.
 */
export const THEME_GROUPS: { title: string; looks: Look[] }[] = [
  { title: 'Apple', looks: [ios, iosDark, glass] },
  { title: 'Стекло и свет', looks: [crystal, aurora, ocean, forest] },
  { title: 'Чёрный и один цвет', looks: [orange, tiffany, red, green, crypto, contrast] },
  { title: 'С характером', looks: [luxury, yellow, code, brutal, clay, fluent] },
  { title: 'Спокойные', looks: [midnight, mint, paper] },
]

export const THEMES: Look[] = THEME_GROUPS.flatMap((g) => g.looks)

const THEME_KEY = 'sz-theme'
const TEXT_KEY = 'sz-text'
const AUTO_KEY = 'sz-text-auto'
const CALM_KEY = 'sz-calm'
const SEASON_KEY = 'sz-season'

export const TEXT_STEPS = [
  { id: 's', label: 'A−', hint: 'мельче', value: 0.92 },
  { id: 'm', label: 'A', hint: 'обычный', value: 1 },
  { id: 'l', label: 'A+', hint: 'крупнее', value: 1.14 },
  { id: 'xl', label: 'A++', hint: 'крупный', value: 1.3 },
] as const

export interface Display {
  themeId: string
  text: string
  /** подстраивать текст под ширину экрана: на мониторе 27″ всё крупнее */
  auto: boolean
  /** спокойный фон: без плывущих пятен и бегущих рамок */
  calm: boolean
  /** погода и время года за стеклом: снег зимой, дождь в дождь */
  season: boolean
}

function store(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function read(key: string): string | null {
  try {
    return store()?.getItem(key) ?? null
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    store()?.setItem(key, value)
  } catch {
    /* без хранилища выбор проживёт до перезагрузки */
  }
}

export function defaultThemeId(): string {
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'ios' : 'ios-dark'
  } catch {
    return 'ios-dark'
  }
}

export function themeById(id: string): Look {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === defaultThemeId()) ?? THEMES[0]!
}

/** Сохранённая тема; удалённые («Графит», «Лаванда») и неизвестные — к теме по умолчанию */
export function readThemeId(): string {
  const v = read(THEME_KEY)
  return v && THEMES.some((t) => t.id === v) ? v : defaultThemeId()
}

function readDisplay(): Display {
  const text = read(TEXT_KEY)
  return {
    themeId: readThemeId(),
    text: TEXT_STEPS.some((s) => s.id === text) ? text! : 'm',
    auto: read(AUTO_KEY) !== '0',
    calm: read(CALM_KEY) === '1',
    // по умолчанию включено: это первое, ради чего стоит открыть приложение
    season: read(SEASON_KEY) !== '0',
  }
}

/** camelCase → --kebab-case */
function cssVar(key: string): string {
  // цифры не отделяются: surface2 → --surface2, ring1 → --ring1
  return '--' + key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())
}

/** Полный набор CSS-переменных темы — для <html> и для живых превью */
export function lookVars(look: Look): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries({ ...BASE_VARS, ...look.vars })) out[cssVar(k)] = v
  out['--font-body'] = look.fonts.body
  out['--font-display'] = look.fonts.display
  out['--font-mono'] = look.fonts.mono
  // светлые логотипы (JavaScript, Vitest) на светлом фоне чуть темнеют — см. BrandIcon
  out['--brand-mix'] = look.dark ? '100%' : '72%'
  return out
}

/** Множитель под ширину окна: 1 на телефоне и ноутбуке, до 1.5 на 4K без масштабирования */
function autoFactor(): number {
  const w = window.innerWidth
  return Math.min(1.5, Math.max(1, 0.75 + w / 5000))
}

let state: Display = typeof window === 'undefined' ? { themeId: 'ios-dark', text: 'm', auto: true, calm: false, season: true } : readDisplay()
const listeners = new Set<() => void>()

function scale(look: Look): number {
  const step = TEXT_STEPS.find((s) => s.id === state.text)?.value ?? 1
  return Math.round(look.textScale * step * (state.auto ? autoFactor() : 1) * 1000) / 1000
}

function ensureFonts(href: string, id = 'sz-theme-fonts'): void {
  let link = document.getElementById(id) as HTMLLinkElement | null
  if (!link) {
    link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    document.head.appendChild(link)
  }
  if (link.href !== href) link.href = href
}

/** Шрифты всех тем разом — для экрана выбора, где превью рисуются своими шрифтами */
export function loadAllThemeFonts(): void {
  const hrefs = [...new Set(THEMES.map((t) => t.fonts.href))]
  hrefs.forEach((href, i) => ensureFonts(href, 'sz-fonts-' + i))
}

// ── подсветка под курсором: одна пара переменных на весь документ ──
let spotOn = false
let raf = 0
let lastX = -9999
let lastY = -9999

function onPointerMove(e: PointerEvent): void {
  lastX = e.clientX
  lastY = e.clientY
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const root = document.documentElement.style
    root.setProperty('--mx', lastX + 'px')
    root.setProperty('--my', lastY + 'px')
  })
}

function setSpotlight(on: boolean): void {
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const want = on && canHover
  if (want === spotOn) return
  spotOn = want
  if (want) window.addEventListener('pointermove', onPointerMove, { passive: true })
  else {
    window.removeEventListener('pointermove', onPointerMove)
    document.documentElement.style.setProperty('--mx', '-9999px')
    document.documentElement.style.setProperty('--my', '-9999px')
  }
}

function applyDisplay(animate: boolean): void {
  const look = themeById(state.themeId)
  const root = document.documentElement

  if (animate) {
    root.classList.add('theme-switching')
    window.setTimeout(() => root.classList.remove('theme-switching'), 560)
  }

  for (const [k, v] of Object.entries(lookVars(look))) root.style.setProperty(k, v)
  root.style.setProperty('--fs', String(scale(look)))
  root.style.colorScheme = look.dark ? 'dark' : 'light'
  root.dataset.theme = look.id
  root.dataset.press = look.press
  if (state.calm) root.dataset.calm = ''
  else delete root.dataset.calm

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.vars.bg ?? '#000000')
  ensureFonts(look.fonts.href)
  setSpotlight(look.spotlight && !state.calm)
}

/** Вызывается один раз до первого рендера */
export function initDisplay(): void {
  document.documentElement.style.setProperty('--mx', '-9999px')
  document.documentElement.style.setProperty('--my', '-9999px')
  applyDisplay(false)
  let t = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(t)
    t = window.setTimeout(() => {
      if (state.auto) document.documentElement.style.setProperty('--fs', String(scale(themeById(state.themeId))))
    }, 120)
  })
}

export function setDisplay(patch: Partial<Display>): void {
  const themeChanged = patch.themeId !== undefined && patch.themeId !== state.themeId
  state = { ...state, ...patch }
  write(THEME_KEY, state.themeId)
  write(TEXT_KEY, state.text)
  write(AUTO_KEY, state.auto ? '1' : '0')
  write(CALM_KEY, state.calm ? '1' : '0')
  write(SEASON_KEY, state.season ? '1' : '0')
  applyDisplay(themeChanged)
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useDisplay(): Display {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

/** Прежний вызов: выставить тему по id */
export function applyTheme(id: string, animate = false): void {
  if (animate) setDisplay({ themeId: id })
  else {
    state = { ...state, themeId: id }
    applyDisplay(false)
  }
}
