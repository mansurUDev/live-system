import { useState } from 'react'
import type { CSSProperties } from 'react'
import { showKindLabel } from '../../constants'
import { fs, C, tint } from '../../theme'
import type { Show } from '../../types'
import { Icon } from '../shell/Icon'

interface Props {
  show: Show
  /** ширина обложки в пикселях; высота считается по пропорции 2:3 */
  width: number
  /** покачивается сама по себе — для крупных обложек «смотрю сейчас» */
  idle?: boolean
  /** доля просмотренного 0..1; полоса внизу обложки */
  progress?: number | null
}

/**
 * Обложка записи.
 *
 * Картинок у записей нет и взять их неоткуда, поэтому обложка рисуется из
 * цвета самой записи: градиент, световое пятно сверху и название внизу.
 * Выходит не заглушка, а узнаваемая карточка — цвет у каждой записи свой.
 */
export function Poster({ show, width, idle = false, progress = null }: Props) {
  const c = show.color
  const finished = !!show.finishedAt
  // на миниатюре подписи не читаются и только мнут друг друга — оставляем
  // чистый цвет: название всё равно стоит рядом, в самой строке
  const bare = width < 64
  // битая ссылка не должна оставлять дырку: показываем нарисованную обложку
  const [broken, setBroken] = useState(false)
  const cover = show.cover && !broken ? show.cover : null
  // на узкой обложке подпись вида налезает на оценку
  const roomy = width >= 96
  return (
    <span
      className={`poster${idle ? ' poster-idle' : ''}`}
      style={{
        display: 'block',
        width,
        height: Math.round(width * 1.5),
        borderRadius: Math.max(8, Math.round(width * 0.08)),
        background: `radial-gradient(120% 80% at 22% 12%, ${tint(c, 0.75)}, transparent 55%), linear-gradient(155deg, ${c}, color-mix(in srgb, ${c} 30%, #05070B) 62%, #05070B)`,
        boxShadow: `0 ${Math.round(width * 0.16)}px ${Math.round(width * 0.3)}px -${Math.round(width * 0.14)}px color-mix(in srgb, ${c} 55%, transparent)`,
        filter: show.dropped || finished ? 'saturate(.5)' : undefined,
        opacity: show.dropped ? 0.6 : 1,
      }}
    >
      {cover && (
        <img
          src={cover}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      )}
      {roomy && !cover && <span style={{ ...kind, fontSize: fs(Math.max(8.5, width * 0.085)) }}>{showKindLabel(show.kind)}</span>}
      {!bare && show.rating > 0 && (
        <span style={{ ...badge, fontSize: fs(Math.max(9, width * 0.09)) }}>
          <Icon name="star" size={Math.max(9, Math.round(width * 0.09))} filled />
          {show.rating}
        </span>
      )}
      {!bare && !cover && (
      <span
        style={{
          position: 'absolute',
          left: '8%',
          right: '8%',
          bottom: progress !== null ? '13%' : '7%',
          fontSize: fs(Math.max(10.5, width * 0.115)),
          fontWeight: 800,
          lineHeight: 1.2,
          color: '#fff',
          textShadow: '0 2px 10px rgba(0,0,0,.6)',
          // переносим по словам: разрыв посреди слова на узкой обложке читается плохо
          overflowWrap: 'break-word',
          hyphens: 'auto',
        }}
      >
        {show.title}
      </span>
      )}
      {progress !== null && (
        <span style={bar}>
          <span style={{ display: 'block', height: '100%', borderRadius: 3, width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`, background: '#fff' }} />
        </span>
      )}
      {finished && !bare && (
        <span style={{ ...stamp, color: C.ok }}>
          <Icon name="check" size={Math.max(11, Math.round(width * 0.11))} stroke={3} />
        </span>
      )}
    </span>
  )
}

const kind: CSSProperties = {
  position: 'absolute',
  top: '7%',
  left: '8%',
  fontWeight: 700,
  letterSpacing: '.1em',
  textTransform: 'uppercase',
  color: 'rgba(255,255,255,.82)',
  textShadow: '0 1px 6px rgba(0,0,0,.5)',
}

const badge: CSSProperties = {
  position: 'absolute',
  top: '6%',
  right: '7%',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 3,
  padding: '2px 6px',
  borderRadius: 7,
  background: 'rgba(8,10,14,.55)',
  color: '#FFD8A8',
  fontWeight: 800,
  backdropFilter: 'blur(4px)',
}

const bar: CSSProperties = {
  position: 'absolute',
  left: '8%',
  right: '8%',
  bottom: '6%',
  height: 4,
  borderRadius: 3,
  background: 'rgba(0,0,0,.4)',
  overflow: 'hidden',
}

const stamp: CSSProperties = {
  position: 'absolute',
  top: '7%',
  right: '7%',
  width: '22%',
  aspectRatio: '1',
  borderRadius: '50%',
  background: 'rgba(8,10,14,.6)',
  display: 'grid',
  placeItems: 'center',
  backdropFilter: 'blur(4px)',
}
