import { useState } from 'react'
import type { CSSProperties } from 'react'
import { fs, btnAccent, C, card, DISPLAY, input, MONO } from '../theme'
import { useAuth } from '../state/AuthProvider'

export function LoginScreen() {
  const { login } = useAuth()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    if (!value.trim()) {
      setError('Введи код — любое слово или число')
      return
    }
    login(value)
  }

  return (
    <div style={screen}>
      <div className="bg-mist" />
      <div className="screen-in" style={{ ...card({ padding: '30px 24px 24px' }), ...panel }}>
        <span style={mark}>С</span>
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fs(24), letterSpacing: '-.02em', margin: '16px 0 0', color: C.textBright }}>
          С возвращением
        </h1>
        <div style={{ fontSize: fs(14), color: C.muted, marginTop: 6 }}>Введи свой код — под ним лежат твои записи</div>

        <div style={{ marginTop: 22, textAlign: 'left' }}>
          <div style={{ fontSize: fs(13), color: C.muted, fontWeight: 500 }}>Код доступа</div>
          <input
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
            }}
            autoFocus
            maxLength={40}
            // Без примера: подсказка в поле работала бы готовым ключом к чужим данным
            placeholder="слово или число"
            style={{ ...input, fontFamily: MONO, letterSpacing: '1px', fontSize: fs(16), padding: '12px 14px' }}
          />
        </div>

        {error && <div style={{ color: C.dangerText, fontSize: fs(13.5), marginTop: 10, textAlign: 'left' }}>{error}</div>}

        <button className="h-accent h-press" style={{ ...btnAccent, width: '100%', marginTop: 16, padding: '13px 17px', fontSize: fs(15) }} onClick={submit}>
          Войти
        </button>

        <div style={{ fontSize: fs(12.5), color: C.dim, marginTop: 14, lineHeight: 1.5 }}>
          Личный код — чтобы данные не смешивались, если приложением пользуется кто-то ещё. Придумай любой и запомни.
        </div>
      </div>
    </div>
  )
}

const screen: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 200,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  background: C.bg,
  animation: 'fadeSwap .18s ease',
}

const panel: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  width: 'min(400px, 100%)',
  boxSizing: 'border-box',
  textAlign: 'center',
}

const mark: CSSProperties = {
  fontFamily: DISPLAY,
  fontWeight: 700,
  fontSize: fs(20),
  width: 48,
  height: 48,
  borderRadius: 14,
  display: 'inline-grid',
  placeItems: 'center',
  background: C.accent,
  color: C.accentInk,
}
