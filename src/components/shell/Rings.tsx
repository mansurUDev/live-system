import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

interface Props {
  size: number
  /** доли 0..1, снаружи внутрь; не больше трёх колец */
  values: number[]
  stroke?: number
  children?: ReactNode
}

/**
 * Концентрические кольца прогресса: путь, английский, чтение. Цвета берутся
 * из темы (--ring1..3), при появлении кольца дорисовываются от нуля.
 */
export function Rings({ size, values, stroke, children }: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // у крупных колец штрих тоньше: иначе внутреннее кольцо съедает место под число
  const sw = stroke ?? (size >= 160 ? Math.round(size / 14) : Math.max(7, Math.round(size / 10)))
  const gap = Math.max(2, Math.round(sw / 4))
  const c = size / 2

  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', display: 'block' }} aria-hidden="true">
        {values.slice(0, 3).map((v, i) => {
          const r = c - sw / 2 - i * (sw + gap)
          if (r <= sw) return null
          const len = 2 * Math.PI * r
          const frac = Math.max(0, Math.min(1, v))
          return (
            <g key={i}>
              <circle cx={c} cy={c} r={r} fill="none" style={{ stroke: 'var(--ring-track)', strokeWidth: sw }} />
              <circle
                className="sz-ring"
                cx={c}
                cy={c}
                r={r}
                fill="none"
                strokeLinecap={frac > 0 ? 'round' : 'butt'}
                strokeDasharray={len}
                style={{
                  stroke: `var(--ring${i + 1})`,
                  strokeWidth: sw,
                  strokeDashoffset: ready ? len * (1 - frac) : len,
                  transitionDelay: `${i * 130}ms`,
                }}
              />
            </g>
          )
        })}
      </svg>
      {children && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          {children}
        </div>
      )}
    </div>
  )
}
