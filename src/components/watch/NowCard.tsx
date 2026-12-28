import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { showKindLabel } from '../../constants'
import { fs, C, btnAccent, btnGhostSm, card, MONO } from '../../theme'
import type { Show } from '../../types'
import { usePhoto } from '../../hooks/usePhoto'
import { Poster } from './Poster'

interface Props {
  show: Show
  /** +1 серия (у фильма — +10 минут): позиция двигается одним нажатием */
  onBump: () => void
  onOpen: () => void
  isMobile: boolean
}

/**
 * Крупная карточка начатого: обложка, где остановился и одна кнопка, которая
 * двигает позицию. Раньше, чтобы отметить серию, нужно было раскрыть запись,
 * попасть в поле и сохранить — ради одного числа это слишком долго.
 */
export function NowCard({ show, onBump, onOpen, isMobile }: Props) {
  const photo = usePhoto()
  const isFilm = show.kind === 'film'
  const [fly, setFly] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const bump = () => {
    onBump()
    setFly((n) => n + 1)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setFly(0), 900)
  }

  const position = isFilm
    ? show.minute > 0
      ? `на ${show.minute} минуте`
      : 'ещё не начал'
    : `сезон ${show.season || 1} · серия ${show.episode || 0}` + (show.minute > 0 ? ` · ${show.minute} мин` : '')

  return (
    <article style={{ ...card({ padding: isMobile ? 12 : 14 }), display: 'flex', gap: isMobile ? 12 : 16, minWidth: 0 }}>
      {photo.view}
      {/* обложка показывает картинку целиком; саму запись открывает «Поправить»,
          так что ничего не теряется */}
      <button
        className="poster-wrap h-press"
        onClick={show.cover ? () => photo.open(show.cover!) : onOpen}
        aria-label={show.cover ? `Посмотреть обложку «${show.title}»` : `Открыть «${show.title}»`}
        style={{ ...posterBtn, cursor: show.cover ? 'zoom-in' : 'pointer' }}
      >
        <Poster show={show} width={isMobile ? 84 : 104} idle />
      </button>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: fs(11), fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: C.accentBright }}>
          {showKindLabel(show.kind)}
        </div>
        <div style={{ fontSize: fs(16.5), fontWeight: 700, color: C.textBright, marginTop: 5, overflowWrap: 'anywhere', lineHeight: 1.25 }}>
          {show.title}
        </div>
        <div style={{ fontFamily: MONO, fontSize: fs(12.5), color: C.muted, marginTop: 5 }}>{position}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 12, flexWrap: 'wrap', position: 'relative' }}>
          <button className="h-accent h-press" style={{ ...btnAccent, fontSize: fs(13), padding: '9px 14px' }} onClick={bump}>
            {isFilm ? '+10 минут' : '+1 серия'}
          </button>
          <button className="h-ghost h-press" style={{ ...btnGhostSm, fontSize: fs(13) }} onClick={onOpen}>
            Поправить
          </button>
          {fly > 0 && (
            <span key={fly} aria-hidden="true" style={flyStyle}>
              {isFilm ? '+10' : '+1'}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

const posterBtn: CSSProperties = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  perspective: '700px',
  flex: 'none',
  display: 'block',
}

const flyStyle: CSSProperties = {
  position: 'absolute',
  left: 26,
  top: 2,
  fontFamily: MONO,
  fontSize: 'calc(17px * var(--fs, 1))',
  fontWeight: 800,
  color: 'var(--accent-bright)',
  pointerEvents: 'none',
  animation: 'flyUp .9s cubic-bezier(.2,.8,.3,1) forwards',
}
