/** Переключатель в духе iOS: зелёная дорожка, белый бегунок с тенью и пружиной */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="h-press"
      style={{
        position: 'relative',
        width: 52,
        height: 32,
        flex: 'none',
        borderRadius: 999,
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        background: on ? 'var(--ok)' : 'var(--surface3)',
        boxShadow: 'var(--inner-shadow)',
        transition: 'background .25s var(--ease)',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: on ? 22 : 2,
          width: 28,
          height: 28,
          borderRadius: '50%',
          background: '#FFFFFF',
          boxShadow: '0 3px 8px rgba(0,0,0,.22), 0 1px 1px rgba(0,0,0,.14)',
          transition: 'left .34s var(--spring)',
        }}
      />
    </button>
  )
}
