import type { CSSProperties } from 'react'
import { PRIMARY, primaryOf } from '../../nav'
import { NAV_H } from '../../theme'
import type { Tab } from '../../types'
import { Icon } from './Icon'

interface Props {
  tab: Tab
  onGo: (tab: Tab) => void
}

/**
 * Нижняя панель телефона. Вид целиком из темы: у iOS и «Бумаги» — во всю
 * ширину с размытием, у Liquid Glass, «Авроры», «Пластилина» и брутализма —
 * парящая капсула над контентом. Индикатор активного раздела перетекает между
 * пунктами пружиной.
 */
export function NavBar({ tab, onGo }: Props) {
  const active = primaryOf(tab)
  const index = Math.max(0, PRIMARY.findIndex((p) => p.key === active))

  return (
    <nav style={bar} aria-label="Разделы">
      <div style={{ ...drop, left: `calc(${index} * 20% + 10% - 29px)` }} />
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
            <span style={{ ...iconWrap, color: on ? 'var(--nav-active-icon)' : 'inherit', transform: on ? 'translateY(-1px) scale(1.08)' : 'none' }}>
              <Icon name={it.icon} size={23} stroke={on ? 2.1 : 1.8} />
            </span>
            <span style={label(on)}>{it.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

const bar: CSSProperties = {
  position: 'fixed',
  left: 'var(--nav-inset)',
  right: 'var(--nav-inset)',
  bottom: 'calc(var(--nav-inset) + var(--nav-lift))',
  zIndex: 70,
  height: `calc(${NAV_H}px + var(--nav-pad))`,
  paddingBottom: 'var(--nav-pad)',
  display: 'grid',
  gridTemplateColumns: 'repeat(5, 1fr)',
  boxSizing: 'border-box',
  background: 'var(--nav-bg)',
  border: 'var(--nav-border)',
  borderRadius: 'var(--nav-radius)',
  boxShadow: 'var(--nav-shadow)',
  backdropFilter: 'var(--nav-blur)',
  WebkitBackdropFilter: 'var(--nav-blur)',
}

const drop: CSSProperties = {
  position: 'absolute',
  top: 6,
  width: 58,
  height: 32,
  borderRadius: 16,
  background: 'var(--nav-indicator)',
  border: 'var(--nav-indicator-border)',
  boxSizing: 'border-box',
  transition: 'left .45s var(--spring)',
  pointerEvents: 'none',
}

function btn(on: boolean): CSSProperties {
  return {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: NAV_H,
    background: 'none',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    fontFamily: 'inherit',
    color: on ? 'var(--nav-active-label)' : 'var(--nav-ink)',
  }
}

const iconWrap: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  height: 32,
  transition: 'transform .38s var(--spring)',
}

function label(on: boolean): CSSProperties {
  return {
    fontSize: 'min(calc(11px * var(--fs, 1)), 13px)',
    fontWeight: on ? 700 : 500,
    lineHeight: 1,
    whiteSpace: 'nowrap',
  }
}
