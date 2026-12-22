import { useEffect } from 'react'
import type { ReactNode, SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { useScrollLock } from '../../hooks/useScrollLock'
import { fs, C, iconBtn, modalCard, modalOverlay, modalScrim } from '../../theme'
import { Icon } from '../shell/Icon'

interface Props {
  title: string
  width?: number
  onClose: () => void
  children: ReactNode
  /** нижняя строка с кнопками */
  footer?: ReactNode
}

/** События окна не должны всплывать по дереву React в карточку, из которой его открыли */
const stop = (e: SyntheticEvent) => e.stopPropagation()

export function Modal({ title, width = 500, onClose, children, footer }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useScrollLock()

  // Портал в body обязателен: экраны живут внутри анимированной обёртки и
  // стеклянных карточек, а transform и backdrop-filter у предка делают его
  // точкой отсчёта для position: fixed — окно вставало по середине всей
  // страницы, а не окна браузера, и уезжало при прокрутке.
  return createPortal(
    <div
      data-overlay
      style={modalOverlay}
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
      onContextMenu={stop}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
    >
      <div aria-hidden="true" style={modalScrim} />
      <div role="dialog" aria-modal="true" aria-label={title} style={modalCard(width)} onClick={stop}>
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
    </div>,
    document.body,
  )
}
