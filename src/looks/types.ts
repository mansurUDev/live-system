/**
 * Оформления («looks»). Тема — это не только палитра: у каждой свои карточки,
 * кнопки, панель навигации, фон, шрифты, скругления и характер движения.
 *
 * Всё выражено CSS-переменными: хелперы в theme.ts и правила в global.css
 * читают `var(--card-bg)`, `var(--nav-inset)` и т.п., а applyTheme ставит
 * значения на <html>. Поэтому смена оформления перекрашивает и новые экраны,
 * и старые, не трогая их код, а живое превью темы — это просто контейнер с
 * переменными этой темы.
 */

export type LookVars = Record<string, string>

export interface Look {
  id: string
  name: string
  /** одна строка о характере */
  mood: string
  dark: boolean
  vars: LookVars
  fonts: { body: string; display: string; mono: string; href: string }
  /** множитель размера текста темы: у iOS основной текст 17pt, у остальных 15–16 */
  textScale: number
  /** подсветка карточек под курсором — только там, где тема её рисует */
  spotlight: boolean
  /** нажатие «сдвигает» кнопку вместо уменьшения — для тем с жёсткой тенью */
  press: 'scale' | 'shift'
}

const G = 'https://fonts.googleapis.com/css2?'
export const fontsHref = (families: string) => G + families + '&display=swap'

/**
 * Значения по умолчанию. Тема переопределяет только то, что у неё отличается;
 * цветовые токены (bg, surface, text…) задаёт каждая тема сама.
 */
export const BASE_VARS: LookVars = {
  // карточки
  cardBg: 'var(--surface)',
  cardBorder: '1px solid var(--line)',
  cardShadow: 'none',
  cardBlur: 'none',
  innerBg: 'var(--surface2)',
  innerBorder: '1px solid var(--line)',
  innerShadow: 'none',
  // кнопки
  btnBg: 'var(--accent)',
  btnInk: 'var(--accent-ink)',
  btnBorder: '1px solid transparent',
  btnShadow: 'none',
  btnWeight: '700',
  ghostBg: 'var(--surface2)',
  ghostInk: 'var(--text)',
  ghostBorder: '1px solid var(--line)',
  ghostShadow: 'none',
  chipBg: 'var(--surface2)',
  chipBorder: '1px solid var(--line)',
  inputBorder: '1px solid var(--line)',
  inputShadow: 'none',
  // отметки и прогресс
  checkRadius: '8px',
  checkBorder: '2px',
  barH: '6px',
  barTrack: 'var(--surface3)',
  barFill: 'var(--accent)',
  barBorder: 'none',
  ring1: 'var(--accent)',
  ring2: 'var(--ok)',
  ring3: 'var(--info)',
  ringTrack: 'var(--surface3)',
  heroBg: 'var(--card-bg)',
  // главная карточка может жить в своей палитре (у «Крипто» она лаймовая):
  // тема задаёт --hero-*, карточка переназначает на себе базовые переменные
  heroTextBright: 'var(--text-bright)',
  heroText: 'var(--text)',
  heroTextSoft: 'var(--text-soft)',
  heroMuted: 'var(--muted)',
  heroDim: 'var(--dim)',
  heroLabel: 'var(--label-color)',
  heroAccent: 'var(--accent)',
  heroRing1: 'var(--ring1)',
  heroRing2: 'var(--ring2)',
  heroRing3: 'var(--ring3)',
  heroRingTrack: 'var(--ring-track)',
  heroBarTrack: 'var(--bar-track)',
  heroBarFill: 'var(--bar-fill)',
  heroInnerBg: 'var(--inner-bg)',
  heroInnerBorder: 'var(--inner-border)',
  glowOn: '0',
  glowStops: 'transparent',
  // текст
  labelSize: '12px',
  labelWeight: '700',
  labelTracking: '.1em',
  labelTransform: 'uppercase',
  labelColor: 'var(--muted)',
  labelBefore: '""',
  labelFont: 'var(--font-body)',
  titleWeight: '700',
  titleTracking: '-.015em',
  titleAfter: '""',
  titleAfterAnim: 'none',
  smoothing: 'antialiased',
  // навигация: по умолчанию панель во всю ширину снизу
  navBg: 'color-mix(in srgb, var(--bg) 84%, transparent)',
  navBorder: '1px solid var(--line)',
  navShadow: 'none',
  navBlur: 'blur(20px) saturate(160%)',
  navInset: '0px',
  navLift: '0px',
  navPad: 'env(safe-area-inset-bottom)',
  navRadius: '0px',
  navIndicator: 'color-mix(in srgb, var(--accent) 18%, transparent)',
  navIndicatorBorder: 'none',
  navActiveIcon: 'var(--accent-bright)',
  navActiveLabel: 'var(--accent-bright)',
  navInk: 'var(--muted)',
  railBg: 'var(--surface)',
  railBorder: '1px solid var(--line)',
  railShadow: 'none',
  railBlur: 'none',
  railInset: '0px',
  railRadius: '0px',
  railActiveBg: 'color-mix(in srgb, var(--accent) 16%, transparent)',
  railActiveInk: 'var(--accent-bright)',
  railIndicator: 'transparent',
  topBg: 'color-mix(in srgb, var(--bg) 82%, transparent)',
  // окна и уведомления
  sheetBg: 'var(--surface)',
  sheetBorder: '1px solid var(--line-strong)',
  sheetShadow: '0 24px 60px rgba(0,0,0,.45)',
  sheetBlur: 'none',
  toastBg: 'var(--surface3)',
  toastInk: 'var(--text-bright)',
  toastBorder: '1px solid var(--line-strong)',
  // скругления
  rCard: '18px',
  rRow: '12px',
  rBtn: '12px',
  rChip: '999px',
  rInput: '12px',
  rSheet: '22px',
  // движение
  ease: 'cubic-bezier(.2,.8,.3,1)',
  spring: 'cubic-bezier(.34,1.4,.64,1)',
  pressScale: '.97',
  // фон
  bgPattern: 'var(--bg)',
  bgA: 'radial-gradient(circle, var(--mist-a), transparent 62%)',
  bgB: 'radial-gradient(circle, var(--mist-b), transparent 62%)',
  bgAnimA: 'driftA 42s ease-in-out infinite',
  bgAnimB: 'driftB 54s ease-in-out infinite',
  bgOpacity: '.55',
  spot: 'none',
  mistA: 'transparent',
  mistB: 'transparent',
}

/** Подсветка под курсором: слой фона карточки, привязанный к окну */
export const spot = (rgba: string, size = 460) =>
  `radial-gradient(${size}px circle at var(--mx) var(--my), ${rgba}, transparent 45%) fixed`
