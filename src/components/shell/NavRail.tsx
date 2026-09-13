import type { CSSProperties } from 'react'
import { PRIMARY, primaryOf } from '../../nav'
import { DISPLAY, RAIL_W } from '../../theme'
import type { SyncState } from '../../state/useCloudSync'
import type { Tab } from '../../types'
import { Icon } from './Icon'

interface Props {
  tab: Tab
  sync: SyncState
  onGo: (tab: Tab) => void
}

const SYNC_COLOR: Record<SyncState, string> = {
  off: 'var(--dim)',
  denied: 'var(--accent)',
  idle: 'var(--ok)',
  saving: 'var(--info)',
  error: 'var(--danger)',
}

const SYNC_HINT: Record<SyncState, string> = {
  off: 'Облако не подключено — данные только на этом устройстве',
  denied: 'Код не в списке разрешённых — данные останутся здесь',
  idle: 'В облаке: доступно с любого устройства по этому коду',
  saving: 'Сохраняю в облако…',
  error: 'Облако ответило ошибкой — данные пока только здесь',
}

/**
 * Левая рейка компьютера: те же пять разделов. У стеклянных и «мягких» тем
 * она парит с отступом и скруглением, у «Кода» и Windows 11 у активного пункта
 * появляется акцентная полоска слева.
 */
export function NavRail({ tab, sync, onGo }: Props) {
  const active = primaryOf(tab)
  return (
    <nav style={rail} aria-label="Разделы">
      <div style={logo} title="Система жизни">
        <span style={logoMark}>С</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
        {PRIMARY.map((it) => {
          const on = it.key === active
          return (
            <button
              key={it.key}
              onClick={() => onGo(it.key)}
              aria-current={on ? 'page' : undefined}
              className="h-press"
              style={btn(on)}
            >
              {on && <span aria-hidden="true" style={indicator} />}
              <Icon name={it.icon} size={24} stroke={on ? 2.1 : 1.8} />
              <span style={{ fontSize: 'min(calc(12px * var(--fs, 1)), 14px)', fontWeight: on ? 700 : 500, lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                {it.label}
              </span>
            </button>
          )
        })}
      </div>
      <div style={{ flex: 1 }} />
      <div title={SYNC_HINT[sync]} style={syncWrap}>
        <span style={{ color: SYNC_COLOR[sync], display: 'grid', ...(sync === 'saving' ? { animation: 'blink 1.2s ease-in-out infinite' } : null) }}>
          <Icon name="cloud" size={19} />
        </span>
      </div>
    </nav>
  )
}

const rail: CSSProperties = {
  position: 'fixed',
  top: 'var(--rail-inset)',
  bottom: 'var(--rail-inset)',
  left: 'var(--rail-inset)',
  width: RAIL_W,
  zIndex: 70,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  padding: '16px 8px 14px',
  paddingTop: 'calc(16px + env(safe-area-inset-top))',
  boxSizing: 'border-box',
  background: 'var(--rail-bg)',
  border: 'var(--rail-border)',
  borderRadius: 'var(--rail-radius)',
  boxShadow: 'var(--rail-shadow)',
  backdropFilter: 'var(--rail-blur)',
  WebkitBackdropFilter: 'var(--rail-blur)',
}

const logo: CSSProperties = { display: 'grid', placeItems: 'center', height: 46 }

const logoMark: CSSProperties = {
  fontFamily: DISPLAY,
  fontWeight: 800,
  fontSize: 19,
  width: 42,
  height: 42,
  borderRadius: 'min(14px, var(--r-btn))',
  display: 'grid',
  placeItems: 'center',
  background: 'var(--btn-bg)',
  color: 'var(--btn-ink)',
  border: 'var(--btn-border)',
  boxShadow: 'var(--btn-shadow)',
  boxSizing: 'border-box',
}

function btn(on: boolean): CSSProperties {
  return {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '12px 4px 10px',
    borderRadius: 'min(16px, var(--r-card))',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    background: on ? 'var(--rail-active-bg)' : 'transparent',
    color: on ? 'var(--rail-active-ink)' : 'var(--nav-ink)',
    transition: 'background .25s, color .25s',
  }
}

const indicator: CSSProperties = {
  position: 'absolute',
  left: -8,
  top: '30%',
  height: '40%',
  width: 3,
  borderRadius: 3,
  background: 'var(--rail-indicator)',
}

const syncWrap: CSSProperties = { display: 'grid', placeItems: 'center', height: 36, cursor: 'default' }
