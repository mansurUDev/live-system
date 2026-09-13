import { useEffect, useMemo } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { C } from '../../theme'

const COUNT = 70
const COLORS = [C.accent, C.accentBright, C.ok, C.info, 'var(--text-bright)']

/**
 * Залп конфетти без окна и кнопок — на закрытую фазу роадмапа, на серию
 * английского. Частицы считаются один раз, анимируются средствами CSS и
 * убираются сами через три секунды.
 */
export function Confetti({ seed, onDone }: { seed: string; onDone: () => void }) {
  const parts = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const color = COLORS[i % COLORS.length]!
        const style: CSSProperties = {
          position: 'fixed',
          top: '-6vh',
          left: (Math.random() * 100).toFixed(1) + 'vw',
          width: 5 + Math.round(Math.random() * 6),
          height: 6 + Math.round(Math.random() * 8),
          background: color,
          borderRadius: Math.random() < 0.4 ? '50%' : 2,
          transform: `rotate(${Math.round(Math.random() * 360)}deg)`,
          animation: `confettiFall ${(2 + Math.random() * 1.6).toFixed(2)}s ${(Math.random() * 0.6).toFixed(2)}s cubic-bezier(.22,.61,.36,1) forwards`,
          zIndex: 95,
          pointerEvents: 'none',
        }
        return { id: i, style }
      }),
    // новый seed — новый залп
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed],
  )

  useEffect(() => {
    const t = setTimeout(onDone, 3200)
    return () => clearTimeout(t)
  }, [seed, onDone])

  return createPortal(
    <>
      {parts.map((p) => (
        <span key={p.id} style={p.style} />
      ))}
    </>,
    document.body,
  )
}
