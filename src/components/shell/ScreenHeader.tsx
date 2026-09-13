import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIsMobile } from '../../hooks/useIsMobile'
import { C, fs, iconBtn, screenTitle } from '../../theme'
import { Icon } from './Icon'

interface Props {
  title: string
  /** строка под заголовком — дата, число записей */
  sub?: ReactNode
  /** кнопка «назад» — у страниц второго слоя */
  onBack?: () => void
  /** правый край: кнопка добавления, статус */
  right?: ReactNode
}

/**
 * Шапка экрана как в iOS: крупный заголовок, а когда он уезжает за край при
 * прокрутке, сверху проявляется компактная полупрозрачная панель с тем же
 * названием. Панель рисуется порталом в body — внутри анимированного экрана
 * position: fixed считался бы от него, а не от окна.
 */
export function ScreenHeader({ title, sub, onBack, right }: Props) {
  const isMobile = useIsMobile()
  const ref = useRef<HTMLHeadingElement>(null)
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setCompact(!!e && !e.isIntersecting), { rootMargin: '-6px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <header className="rise" style={{ ...wrap, padding: isMobile ? '18px 0 14px' : '30px 0 20px' }}>
        {onBack && (
          <button onClick={onBack} aria-label="Назад" className="h-ghost h-press" style={{ ...iconBtn(40), marginRight: 4 }}>
            <Icon name="back" size={21} />
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 ref={ref} className="sz-title" style={screenTitle(isMobile)}>
            {title}
          </h1>
          {sub && <div style={subStyle}>{sub}</div>}
        </div>
        {right}
      </header>
      {createPortal(
        <div aria-hidden={!compact} style={{ ...bar, opacity: compact ? 1 : 0, transform: compact ? 'none' : 'translateY(-10px)', pointerEvents: compact ? 'auto' : 'none' }}>
          {onBack && (
            <button onClick={onBack} aria-label="Назад" tabIndex={compact ? 0 : -1} className="h-press" style={barBack}>
              <Icon name="back" size={20} />
            </button>
          )}
          <span style={{ fontWeight: 700, fontSize: fs(17), color: C.textBright, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '70%' }}>
            {title}
          </span>
        </div>,
        document.body,
      )}
    </>
  )
}

const wrap: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10 }

const subStyle: CSSProperties = {
  marginTop: 6,
  fontSize: fs(14.5),
  color: C.muted,
  display: 'flex',
  flexWrap: 'wrap',
  gap: '2px 12px',
  alignItems: 'center',
}

const bar: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 'var(--content-left, 0px)',
  right: 0,
  zIndex: 60,
  height: 'calc(52px + env(safe-area-inset-top))',
  paddingTop: 'env(safe-area-inset-top)',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--top-bg)',
  backdropFilter: 'blur(20px) saturate(180%)',
  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
  borderBottom: '1px solid var(--line)',
  transition: 'opacity .22s ease, transform .3s var(--ease)',
}

const barBack: CSSProperties = {
  position: 'absolute',
  left: 10,
  bottom: 8,
  width: 36,
  height: 36,
  display: 'grid',
  placeItems: 'center',
  background: 'none',
  border: 'none',
  color: 'var(--accent-bright)',
  cursor: 'pointer',
}
