import type { CSSProperties } from 'react'
import { BRANDS, type BrandId } from '../../brands'

interface Props {
  id: BrandId
  size?: number
  /** расти вместе с текстом (--fs) */
  fluid?: boolean
  style?: CSSProperties
}

/**
 * Настоящий логотип технологии на плитке с лёгким оттенком фирменного цвета.
 *
 * Сам знак — фирменного цвета, кроме двух крайних случаев: чёрные логотипы
 * (Next.js, Vercel, Prisma) рисуются цветом текста, иначе на тёмной теме они
 * пропали бы, а очень светлые (JavaScript, Vitest) на светлых темах чуть
 * темнеют — насколько, задаёт --brand-mix.
 */
export function BrandIcon({ id, size = 24, fluid = true, style }: Props) {
  const b = BRANDS[id]
  const fill = b.lum < 0.06 ? 'var(--text-bright)' : b.lum > 0.55 ? `color-mix(in srgb, ${b.hex} var(--brand-mix, 100%), #000)` : b.hex
  const box = fluid ? `calc(${size}px * var(--fs, 1))` : `${size}px`
  return (
    <span title={b.title} style={{ ...tile, width: box, height: box, background: `color-mix(in srgb, ${b.hex} 14%, var(--surface2))`, ...style }}>
      <svg viewBox="0 0 24 24" role="img" aria-label={b.title} style={{ width: '62%', height: '62%', display: 'block' }}>
        <path d={b.path} style={{ fill }} />
      </svg>
    </span>
  )
}

const tile: CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  flex: 'none',
  boxSizing: 'border-box',
  borderRadius: 'min(28%, var(--r-chip, 8px))',
  border: '1px solid color-mix(in srgb, var(--text) 9%, transparent)',
  verticalAlign: 'middle',
}
