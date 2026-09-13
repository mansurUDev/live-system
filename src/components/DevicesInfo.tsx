import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { DEV_DEVICES, DEVICES_EVENT } from '../devices'
import { fs, btnGhost, C, MONO } from '../theme'
import { Modal } from './modals/Modal'

/**
 * Окно «Устройства разработки». Смонтировано рядом с InstallPrompt, вне ветки
 * входа, поэтому открывается одинаково и гостю, и вошедшему.
 */
export function DevicesInfo() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onAsk = () => setOpen(true)
    window.addEventListener(DEVICES_EVENT, onAsk)
    return () => window.removeEventListener(DEVICES_EVENT, onAsk)
  }, [])

  if (!open) return null

  const close = () => setOpen(false)

  return createPortal(
    // Слой выше приветственного экрана (z-index 100) и панели установки (101):
    // оверлей модалки сам по себе 80 и ушёл бы под приветствие.
    <div style={layer}>
      <Modal
        title="Устройства разработки"
        width={520}
        onClose={close}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="h-ghost" style={btnGhost} onClick={close}>
              Закрыть
            </button>
          </div>
        }
      >
        <div style={{ fontSize: fs(13.5), color: C.muted, marginTop: 6, lineHeight: 1.5 }}>
          На этих устройствах писалась и собиралась «Система жизни».
        </div>

        {DEV_DEVICES.map((d) => (
          <div key={d.id} style={deviceCard}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: fs(16), fontWeight: 600, color: C.textBright }}>{d.name}</span>
              <span style={kindLabel}>{d.kind}</span>
            </div>
            <div style={{ fontFamily: MONO, fontSize: fs(12.5), color: C.cyanBright, marginTop: 4 }}>{d.config}</div>

            <dl style={{ margin: '10px 0 0' }}>
              {d.specs.map((s) => (
                <div key={s.label} style={specRow}>
                  <dt style={{ color: C.dim }}>{s.label}</dt>
                  <dd style={{ margin: 0, color: C.text }}>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </Modal>
    </div>,
    document.body,
  )
}

const layer: CSSProperties = { position: 'relative', zIndex: 102 }

const deviceCard: CSSProperties = {
  marginTop: 14,
  padding: '14px 16px 8px',
  borderRadius: 14,
  background: 'color-mix(in srgb, var(--muted) 5%, transparent)',
  border: '1px solid color-mix(in srgb, var(--muted) 14%, transparent)',
}

const kindLabel: CSSProperties = {
  fontSize: fs(11),
  letterSpacing: '1.5px',
  textTransform: 'uppercase',
  color: C.dim,
}

const specRow: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '96px 1fr',
  gap: 10,
  padding: '7px 0',
  borderTop: '1px solid color-mix(in srgb, var(--muted) 12%, transparent)',
  fontSize: fs(13),
  lineHeight: 1.45,
}
