import type { Sector } from '../../types'
import { fs } from '../../theme'
import { Icon } from '../shell/Icon'

interface Props {
  sector: Sector
  onToggle: (stepId: string) => void
}

export function StepsList({ sector, onToggle }: Props) {
  return (
    <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
      {sector.steps.map((t) => (
        <div
          key={t.id}
          className="h-row"
          onClick={() => onToggle(t.id)}
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
            cursor: 'pointer',
            padding: '4px 6px',
            borderRadius: 8,
          }}
        >
          <span
            style={{
              width: 19,
              height: 19,
              borderRadius: 5,
              border: `1.5px solid ${t.done ? sector.color : 'color-mix(in srgb, var(--muted) 40%, transparent)'}`,
              background: t.done ? sector.color : 'transparent',
              boxShadow: t.done ? `0 0 10px ${sector.color}77` : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 'none',
              marginTop: 1,
            }}
          >
            <span style={{ color: '#061018', fontWeight: 700, fontSize: fs(13), lineHeight: 1 }}>
              {t.done ? <Icon name="check" size={13} stroke={3} /> : null}
            </span>
          </span>
          <span
            style={{
              flex: 1,
              fontSize: fs(14.5),
              lineHeight: 1.35,
              ...(t.done
                ? { textDecoration: 'line-through', color: 'color-mix(in srgb, var(--muted) 55%, transparent)' }
                : { color: 'var(--text)' }),
            }}
          >
            {t.text}
          </span>
        </div>
      ))}
    </div>
  )
}
