import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { fs, C, iconBtn, modalCard, modalOverlay } from '../../theme'
import { Icon } from '../shell/Icon'

interface Props {
  title: string
  width?: number
  onClose: () => void
  children: ReactNode
  /** нижняя строка с кнопками */
  footer?: ReactNode
}

export function Modal({ title, width = 500, onClose, children, footer }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div style={modalOverlay} onClick={onClose}>
      <div style={modalCard(width)} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              fontSize: fs(18),
              fontWeight: 700,
              fontFamily: 'var(--font-display)',
              letterSpacing: '-.01em',
              color: C.textBright,
              flex: 1,
            }}
          >
            {title}
          </div>
          <button style={iconBtn()} onClick={onClose} aria-label="Закрыть">
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
        {footer}
      </div>
    </div>
  )
}
