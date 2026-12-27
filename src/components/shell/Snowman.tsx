import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

/**
 * Снеговик в углу — единственная вещь в приложении, у которой нет никакого
 * смысла. Появляется, когда идёт снег, качается от нажатия и кидается
 * снежками. Пусть будет.
 */
export function Snowman() {
  const [balls, setBalls] = useState<number[]>([])
  const [shake, setShake] = useState(0)
  const next = useRef(0)

  useEffect(() => {
    if (!balls.length) return
    const t = setTimeout(() => setBalls((list) => list.slice(1)), 1200)
    return () => clearTimeout(t)
  }, [balls])

  const poke = () => {
    next.current += 1
    setShake(next.current)
    setBalls((list) => [...list.slice(-4), next.current])
  }

  return (
    <div style={wrap}>
      {balls.map((id) => (
        <span key={id} aria-hidden="true" style={ball} />
      ))}
      <button type="button" onClick={poke} aria-label="Снеговик" title="Ну давай, толкни" style={btn}>
        <span key={shake} style={{ display: 'block', animation: shake ? 'snowmanShake .7s cubic-bezier(.3,.9,.4,1)' : undefined }}>
          <svg width="58" height="76" viewBox="0 0 58 76" fill="none" aria-hidden="true">
            {/* ветки-руки */}
            <path d="M18 44 L4 34 M8 35 L4 34 L5 30" stroke="#8a6a4a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M40 44 L54 34 M50 35 L54 34 L53 30" stroke="#8a6a4a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            {/* три кома */}
            <ellipse cx="29" cy="62" rx="16" ry="13" fill="#f3f7ff" />
            <ellipse cx="29" cy="44" rx="12.5" ry="11" fill="#fbfdff" />
            <circle cx="29" cy="26" r="9.5" fill="#ffffff" />
            {/* ведро */}
            <path d="M21 20 L37 20 L35 9 L23 9 Z" fill="#6b7a8f" />
            <rect x="19" y="18" width="20" height="3.4" rx="1.6" fill="#8697ad" />
            {/* глаза, нос, пуговицы */}
            <circle cx="25.5" cy="25" r="1.5" fill="#1d2430" />
            <circle cx="32.5" cy="25" r="1.5" fill="#1d2430" />
            <path d="M29 28 L37 30.5 L29 31.5 Z" fill="#f97316" />
            <circle cx="29" cy="40" r="1.6" fill="#1d2430" />
            <circle cx="29" cy="47" r="1.6" fill="#1d2430" />
          </svg>
        </span>
      </button>
    </div>
  )
}

const wrap: CSSProperties = {
  position: 'fixed',
  right: 18,
  // над нижней панелью телефона и её безопасной зоной
  bottom: 'calc(env(safe-area-inset-bottom) + 86px)',
  zIndex: 2,
  pointerEvents: 'none',
}

const btn: CSSProperties = {
  pointerEvents: 'auto',
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  display: 'block',
  opacity: 0.9,
  filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.45))',
}

const ball: CSSProperties = {
  position: 'absolute',
  left: 6,
  top: 28,
  width: 11,
  height: 11,
  borderRadius: '50%',
  background: '#ffffff',
  boxShadow: '0 0 10px rgba(255,255,255,.7)',
  animation: 'snowballToss 1.2s cubic-bezier(.25,.6,.4,1) forwards',
}
