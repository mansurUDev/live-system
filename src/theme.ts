import type { CSSProperties } from 'react'
import { premiumStyle } from './constants'

/**
 * Хелперы стилей. Ни одного конкретного цвета, тени или радиуса: всё берётся
 * из CSS-переменных выбранного оформления (src/looks, src/themes.ts). Размер
 * текста — через fs(): число пикселей умножается на --fs, куда входят
 * множитель темы, выбранный размер текста и ширина экрана.
 */
export const C = {
  bg: 'var(--bg)',
  surface: 'var(--surface)',
  surface2: 'var(--surface2)',
  surface3: 'var(--surface3)',
  line: 'var(--line)',
  lineStrong: 'var(--line-strong)',
  text: 'var(--text)',
  textSoft: 'var(--text-soft)',
  muted: 'var(--muted)',
  dim: 'var(--dim)',
  accent: 'var(--accent)',
  accentBright: 'var(--accent-bright)',
  accentInk: 'var(--accent-ink)',
  ok: 'var(--ok)',
  danger: 'var(--danger)',
  info: 'var(--info)',

  // ── алиасы прежних имён ──
  textBright: 'var(--text-bright)',
  textHead: 'var(--text-bright)',
  faint: 'var(--faint)',
  cyan: 'var(--accent)',
  cyanBright: 'var(--accent-bright)',
  cyanPale: 'var(--accent-bright)',
  dangerPale: 'var(--danger-pale)',
  dangerText: 'var(--danger-text)',
  inputBg: 'var(--input-bg)',
  onAccent: 'var(--accent-ink)',
} as const

export const MONO = 'var(--font-mono)'
/** Заголовки экранов и крупные числа */
export const DISPLAY = 'var(--font-display)'

/** Радиусы: карточка, строка, чип — все задаёт тема */
export const R = { card: 'var(--r-card)', row: 'var(--r-row)', chip: 'var(--r-chip)', btn: 'var(--r-btn)' } as const

/** Размер текста с учётом масштаба: fs(15) → calc(15px * var(--fs)) */
export function fs(px: number): string {
  return `calc(${px}px * var(--fs, 1))`
}

/** Ширина контейнера растёт вместе с текстом, иначе крупный текст задыхается в узкой колонке */
export function w(px: number): string {
  return `calc(${px}px * var(--fs, 1))`
}

/**
 * Полупрозрачный оттенок цвета: `tint(C.accent, .14)`. Через color-mix, а не
 * разбором hex: цвет может быть и CSS-переменной темы.
 */
export function tint(color: string, alpha: number): string {
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`
}

const ANY = (v: string) => v as unknown as undefined

/** Карточка — базовый контейнер интерфейса */
export function card(extra?: CSSProperties): CSSProperties {
  return {
    background: 'var(--card-bg)',
    border: 'var(--card-border)',
    borderRadius: R.card,
    boxShadow: 'var(--card-shadow)',
    backdropFilter: 'var(--card-blur)',
    WebkitBackdropFilter: 'var(--card-blur)',
    boxSizing: 'border-box',
    ...extra,
  }
}

/** То же, что card — имя осталось от прежней версии */
export function plainCard(extra?: CSSProperties): CSSProperties {
  return card(extra)
}

/** Вложенная карточка: читается внутри обычной */
export function innerCard(extra?: CSSProperties): CSSProperties {
  return {
    background: 'var(--inner-bg)',
    border: 'var(--inner-border)',
    boxShadow: 'var(--inner-shadow)',
    borderRadius: R.row,
    boxSizing: 'border-box',
    ...extra,
  }
}

/**
 * Градиентная рамка «в первую очередь» — накладывается поверх card.
 * Рамка нарисована двумя слоями фона: border-image ломает скругления.
 */
export function premiumCard(id: string): CSSProperties {
  const p = premiumStyle(id)
  return {
    border: '1.5px solid transparent',
    background: `linear-gradient(${C.surface}, ${C.surface}) padding-box, linear-gradient(135deg, ${p.a}, ${p.b}) border-box`,
  }
}

/** Чип-переключатель: категории, типы, выбор активности */
export function chipBtn(selected: boolean, color: string): CSSProperties {
  return {
    fontFamily: 'inherit',
    fontSize: fs(13.5),
    fontWeight: selected ? 700 : 500,
    color: selected ? C.textBright : C.textSoft,
    padding: '7px 14px',
    borderRadius: R.chip,
    cursor: 'pointer',
    border: selected ? `1.5px solid ${color}` : 'var(--chip-border)',
    background: selected ? tint(color, 0.18) : 'var(--chip-bg)',
    transition: 'background .15s, border-color .15s, transform .12s',
  }
}

/** Цветной квадратик-маркер рядом с названием */
export function chipDot(color: string): CSSProperties {
  return { display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: color, flex: 'none' }
}

/** Крупный квадратик-маркер (панель сектора, архив) */
export function chipSquare(color: string): CSSProperties {
  return { display: 'inline-block', width: 14, height: 14, borderRadius: 4, background: color, flex: 'none', marginTop: 4 }
}

/** Вкладка-сегмент (полки библиотеки и т.п.) */
export function tabBtn(active: boolean): CSSProperties {
  return {
    fontFamily: 'inherit',
    fontSize: fs(15),
    fontWeight: active ? 700 : 500,
    padding: '9px 16px',
    cursor: 'pointer',
    background: active ? 'var(--card-bg)' : 'transparent',
    border: active ? 'var(--card-border)' : '1px solid transparent',
    boxShadow: active ? 'var(--card-shadow)' : 'none',
    borderRadius: R.chip,
    color: active ? C.textBright : C.muted,
    transition: 'background .2s, color .2s',
    whiteSpace: 'nowrap',
  }
}

/** Переключатель периода в аналитике */
export function periodBtn(active: boolean): CSSProperties {
  return {
    fontFamily: 'inherit',
    fontSize: fs(14),
    fontWeight: active ? 700 : 500,
    padding: '7px 16px',
    cursor: 'pointer',
    borderRadius: R.chip,
    border: active ? `1.5px solid ${C.accent}` : 'var(--chip-border)',
    background: active ? tint(C.accent, 0.16) : 'var(--chip-bg)',
    color: active ? C.accentBright : C.muted,
  }
}

/** Квадрат выбора цвета в формах */
export function swatch(selected: boolean, color: string): CSSProperties {
  return {
    width: 30,
    height: 30,
    padding: 0,
    cursor: 'pointer',
    borderRadius: 10,
    border: `2px solid ${selected ? C.textBright : 'transparent'}`,
    outline: selected ? `2px solid ${color}` : 'none',
    outlineOffset: 1,
    background: color,
  }
}

/** Акцентная кнопка действия */
export const btnAccent: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(15),
  fontWeight: ANY('var(--btn-weight)'),
  color: 'var(--btn-ink)',
  background: 'var(--btn-bg)',
  border: 'var(--btn-border)',
  boxShadow: 'var(--btn-shadow)',
  borderRadius: R.btn,
  padding: '10px 18px',
  cursor: 'pointer',
  transition: 'transform .14s var(--ease), filter .15s, box-shadow .14s',
}

/** Нейтральная кнопка (Отмена, служебные действия) */
export const btnGhost: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(15),
  fontWeight: 600,
  color: 'var(--ghost-ink)',
  background: 'var(--ghost-bg)',
  border: 'var(--ghost-border)',
  boxShadow: 'var(--ghost-shadow)',
  borderRadius: R.btn,
  padding: '10px 16px',
  cursor: 'pointer',
  transition: 'transform .14s var(--ease), border-color .15s, box-shadow .14s',
}

/** Мелкая нейтральная кнопка */
export const btnGhostSm: CSSProperties = {
  ...btnGhost,
  fontSize: fs(13.5),
  padding: '6px 12px',
}

/** Квадратная кнопка-иконка (закрыть, стрелки дней); у капсульных тем — круглая */
export function iconBtn(size = 34): CSSProperties {
  return {
    fontFamily: 'inherit',
    fontSize: fs(15),
    lineHeight: 1,
    color: C.muted,
    background: 'var(--ghost-bg)',
    border: 'var(--ghost-border)',
    boxShadow: 'var(--ghost-shadow)',
    borderRadius: 'min(50%, var(--r-btn))',
    width: size,
    height: size,
    cursor: 'pointer',
    flex: 'none',
    display: 'inline-grid',
    placeItems: 'center',
  }
}

/** Поле ввода */
export const input: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(16),
  color: C.text,
  background: C.inputBg,
  border: 'var(--input-border)',
  boxShadow: 'var(--input-shadow)',
  borderRadius: 'var(--r-input)',
  padding: '11px 13px',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
  marginTop: 5,
}

/** Подпись поля формы */
export const fieldLabel: CSSProperties = { fontSize: fs(14), color: C.muted, fontWeight: 600 }

/** Заголовок секции — размер, регистр и разрядку задаёт тема */
export const sectionLabel: CSSProperties = {
  fontFamily: 'var(--label-font)',
  fontSize: 'calc(var(--label-size) * var(--fs, 1))',
  fontWeight: ANY('var(--label-weight)'),
  letterSpacing: 'var(--label-tracking)',
  textTransform: ANY('var(--label-transform)'),
  color: 'var(--label-color)',
}

/** Переменные главной карточки: тема может дать ей свою палитру через --hero-* */
export const HERO_SCOPE = {
  '--text-bright': 'var(--hero-text-bright)',
  '--text': 'var(--hero-text)',
  '--text-soft': 'var(--hero-text-soft)',
  '--muted': 'var(--hero-muted)',
  '--dim': 'var(--hero-dim)',
  '--label-color': 'var(--hero-label)',
  '--accent': 'var(--hero-accent)',
  '--ring1': 'var(--hero-ring1)',
  '--ring2': 'var(--hero-ring2)',
  '--ring3': 'var(--hero-ring3)',
  '--ring-track': 'var(--hero-ring-track)',
  '--bar-track': 'var(--hero-bar-track)',
  '--bar-fill': 'var(--hero-bar-fill)',
  '--inner-bg': 'var(--hero-inner-bg)',
  '--inner-border': 'var(--hero-inner-border)',
} as CSSProperties

/** Класс подписи секции: у темы «Код» перед ней появляется «// » */
export const LABEL = 'sz-label'

/** Заголовок экрана */
export function screenTitle(mobile = false): CSSProperties {
  return {
    fontFamily: DISPLAY,
    fontWeight: ANY('var(--title-weight)'),
    fontSize: fs(mobile ? 30 : 36),
    letterSpacing: 'var(--title-tracking)',
    lineHeight: 1.12,
    color: C.textBright,
    margin: 0,
  }
}

/** Крупное число (прогресс, счётчик) */
export const bigNumber: CSSProperties = {
  fontFamily: DISPLAY,
  fontWeight: 700,
  fontSize: fs(34),
  letterSpacing: '-.02em',
  lineHeight: 1,
  fontVariantNumeric: 'tabular-nums',
  color: C.textBright,
}

/** Полоса прогресса: дорожка и заливка */
export const barTrack: CSSProperties = {
  height: 'var(--bar-h)',
  borderRadius: 999,
  background: 'var(--bar-track)',
  border: 'var(--bar-border)',
  overflow: 'hidden',
}
export function barFill(frac: number, color?: string): CSSProperties {
  return {
    height: '100%',
    width: `${Math.max(0, Math.min(1, frac)) * 100}%`,
    background: color ?? 'var(--bar-fill)',
    borderRadius: 999,
    transition: 'width .7s var(--ease)',
  }
}

/** Ярлык-пилюля: «сейчас», «просрочено», категория */
export function pill(color: string): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontFamily: MONO,
    fontSize: fs(11.5),
    fontWeight: 700,
    letterSpacing: '.04em',
    textTransform: 'uppercase',
    padding: '3px 9px',
    borderRadius: R.chip,
    background: tint(color, 0.18),
    color,
    whiteSpace: 'nowrap',
  }
}

/** Текст ошибки в форме */
export const errText: CSSProperties = { color: C.dangerText, fontSize: fs(14), marginTop: 10 }

/** Заметное, но не тревожное сообщение в форме — «такая запись уже есть» */
export const noticeBox: CSSProperties = {
  display: 'flex',
  gap: 10,
  alignItems: 'flex-start',
  marginTop: 12,
  padding: '10px 12px',
  borderRadius: R.row,
  border: `1px solid ${tint(C.accent, 0.45)}`,
  background: tint(C.accent, 0.1),
  color: C.textBright,
  fontSize: fs(14),
  lineHeight: 1.45,
}

/** Основной контейнер страницы; на телефоне поля уже — контенту нужна ширина */
export function pageStyle(mobile = false): CSSProperties {
  return { maxWidth: w(1100), margin: '0 auto', padding: mobile ? '0 12px 60px' : '0 24px 70px' }
}

export const page = pageStyle(false)

/** Оверлей модального окна */
export const modalOverlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 80,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 18,
  boxSizing: 'border-box',
  // прокрутка внутри окна не должна докручивать страницу под ним
  overscrollBehavior: 'contain',
  animation: 'fadeSwap .18s ease',
}

/**
 * Затемнение под модалкой — сосед карточки, а не её родитель: размытие фона у
 * родителя отрезало бы карточке страницу, и её собственное стекло
 * (--sheet-blur) размывало бы одну заливку. У стеклянных тем окно из-за этого
 * просвечивало насквозь.
 */
export const modalScrim: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'var(--scrim)',
  backdropFilter: 'blur(6px)',
  WebkitBackdropFilter: 'blur(6px)',
}

/** Карточка модального окна */
export function modalCard(width: number): CSSProperties {
  return {
    background: 'var(--sheet-bg)',
    border: 'var(--sheet-border)',
    boxShadow: 'var(--sheet-shadow)',
    backdropFilter: 'var(--sheet-blur)',
    WebkitBackdropFilter: 'var(--sheet-blur)',
    borderRadius: 'var(--r-sheet)',
    padding: '20px 22px',
    width: `min(${w(width)}, 100%)`,
    maxHeight: '88vh',
    overflow: 'auto',
    overscrollBehavior: 'contain',
    boxSizing: 'border-box',
    // над затемнением: оно соседний слой с position: fixed
    position: 'relative',
    animation: 'popIn .3s var(--spring)',
  }
}

/** Всплывающая панель у точки нажатия: контекстное меню, выбор времени */
export function popoverPanel(extra?: CSSProperties): CSSProperties {
  return {
    background: 'var(--sheet-bg)',
    border: 'var(--sheet-border)',
    boxShadow: 'var(--sheet-shadow)',
    backdropFilter: 'var(--sheet-blur)',
    WebkitBackdropFilter: 'var(--sheet-blur)',
    borderRadius: 'min(var(--r-sheet), 16px)',
    boxSizing: 'border-box',
    ...extra,
  }
}

/** Кнопка ✎ — вызов формы правки на карточке */
export const btnEdit: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(14),
  color: C.muted,
  background: 'none',
  border: `1px solid ${C.line}`,
  borderRadius: 10,
  padding: '7px 10px',
  cursor: 'pointer',
}

/** Кнопка «Удалить …» — текстовая, пунктирное подчёркивание */
export const btnDeleteLink: CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: fs(14),
  color: C.danger,
  textDecoration: 'underline dotted',
}

/** Кнопка подтверждения удаления */
export const btnDeleteConfirm: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(14),
  fontWeight: 700,
  color: C.dangerPale,
  background: tint(C.danger, 0.16),
  border: `1.5px solid ${tint(C.danger, 0.55)}`,
  borderRadius: R.btn,
  padding: '6px 13px',
  cursor: 'pointer',
}

/** Мелкая кнопка отмены рядом с подтверждением удаления */
export const btnCancelSm: CSSProperties = {
  ...btnGhost,
  fontSize: fs(14),
  padding: '6px 13px',
}

/** Высота нижней навигации (без safe-area) — точка отсчёта для дока трекера */
export const NAV_H = 62

/** Ширина левой рейки навигации на компьютере */
export const RAIL_W = 96

/** Фон/рамка плитки активности — общие для всех размеров трекера */
export function actTileShell(color: string, running: boolean): CSSProperties {
  return {
    background: running ? tint(color, 0.18) : 'var(--inner-bg)',
    border: `1.5px solid ${running ? color : C.line}`,
    boxShadow: 'var(--inner-shadow)',
    transition: 'border-color .2s, background .2s, transform .15s',
    '--tile-hov-border': color,
    '--tile-hov-shadow': 'none',
  } as CSSProperties
}
