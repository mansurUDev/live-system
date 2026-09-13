import { useToastMessage } from '../state/ToastProvider'
import { fs } from '../theme'

const style: React.CSSProperties = {
  position: 'fixed',
  left: '50%',
  // --toast-bottom ставит HotDock трекера: тост встаёт над доком, иначе 22px
  bottom: 'calc(var(--toast-bottom, 22px) + env(safe-area-inset-bottom))',
  transform: 'translateX(-50%)',
  zIndex: 97,
  background: 'var(--toast-bg)',
  border: 'var(--toast-border)',
  boxShadow: '0 14px 36px rgba(0,0,0,.28)',
  borderRadius: 'var(--r-row)',
  padding: '10px 18px',
  fontSize: fs(14),
  color: 'var(--toast-ink)',
  fontWeight: 600,
  backdropFilter: 'blur(18px) saturate(160%)',
  WebkitBackdropFilter: 'blur(18px) saturate(160%)',
  animation: 'sheetUp .32s var(--spring)',
  maxWidth: 'calc(100vw - 40px)',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: 14,
}

const actionStyle: React.CSSProperties = {
  flex: 'none',
  minHeight: 40,
  padding: '0 12px',
  margin: '-8px -8px -8px 0',
  border: 'none',
  background: 'none',
  fontFamily: 'inherit',
  fontSize: fs(14),
  fontWeight: 600,
  color: 'inherit',
  textDecoration: 'underline',
  cursor: 'pointer',
}

export function Toasts() {
  const value = useToastMessage()
  if (!value) return null

  return (
    <div style={style} role="status">
      <span style={{ minWidth: 0 }}>{value.message}</span>
      {value.action && (
        <button style={actionStyle} onClick={value.action.onClick}>
          {value.action.label}
        </button>
      )}
    </div>
  )
}
