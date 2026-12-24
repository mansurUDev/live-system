import type { CSSProperties } from 'react'
import { fs, C, MONO, tint } from '../../theme'
import type { RoadmapTopic } from '../../roadmap'
import { BrandIcon } from '../shell/BrandIcon'
import { Icon } from '../shell/Icon'

interface Props {
  topic: RoadmapTopic
  /** ISO момента отметки; null — не изучено */
  doneAt: string | null
  /** только что отмечена — чек-бокс выстреливает */
  pop: boolean
  /** в группе есть логотипы — место под логотип держим в каждой строке, чтобы названия шли ровной колонкой */
  slot: boolean
  onToggle: () => void
}

function fmt(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n: number) => (n < 10 ? '0' : '') + n
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`
}

/** Строка темы: чек-бокс, логотип (только если он у темы есть), название, шаг «что сделать» и критерий; изучённая — зачёркнута с датой */
export function TopicRow({ topic, doneAt, pop, slot, onToggle }: Props) {
  const on = doneAt !== null
  return (
    <button role="checkbox" aria-checked={on} onClick={onToggle} className="h-press h-lift" style={row(on, slot)}>
      <span className={pop ? 'pop ring-out' : undefined} style={box(on)}>
        <Icon name="check" size={15} stroke={2.6} />
      </span>
      {slot && <span style={ico(on)}>{topic.brand && <BrandIcon id={topic.brand} size={24} />}</span>}
      <span style={{ minWidth: 0 }}>
        <span className={on ? 'strike' : undefined} style={title(on)}>
          {topic.title}
        </span>
        {on ? (
          <span style={date}>изучено {fmt(doneAt)}</span>
        ) : (
          <>
            <span style={how}>
              <b style={label}>Что сделать</b>
              {topic.how}
            </span>
            <span style={hint}>
              <b style={label}>Готово, когда</b>
              {topic.hint}
            </span>
          </>
        )}
      </span>
    </button>
  )
}

function row(on: boolean, slot: boolean): CSSProperties {
  return {
    width: '100%',
    display: 'grid',
    gridTemplateColumns: slot ? '24px auto 1fr' : '24px 1fr',
    alignItems: 'start',
    gap: 10,
    padding: '10px 12px',
    background: on ? 'var(--inner-bg)' : 'var(--card-bg)',
    border: on ? '1px solid transparent' : 'var(--card-border)',
    borderRadius: 'var(--r-row)',
    textAlign: 'left',
    cursor: 'pointer',
    color: C.text,
    transition: 'background .2s, border-color .2s, transform .12s',
  }
}

function box(on: boolean): CSSProperties {
  return {
    width: 24,
    height: 24,
    marginTop: 1,
    borderRadius: 'var(--check-radius)',
    border: `var(--check-border) solid ${on ? C.accent : C.lineStrong}`,
    background: on ? C.accent : 'transparent',
    color: on ? C.accentInk : 'transparent',
    display: 'grid',
    placeItems: 'center',
    transition: 'background .18s, border-color .18s',
  }
}

function ico(on: boolean): CSSProperties {
  return {
    width: 'calc(24px * var(--fs, 1))',
    height: 'calc(24px * var(--fs, 1))',
    marginTop: 1,
    display: 'grid',
    placeItems: 'center',
    // изученная тема гаснет вместе с логотипом
    filter: on ? 'grayscale(1)' : 'none',
    opacity: on ? 0.55 : 1,
    transition: 'filter .3s, opacity .3s',
  }
}

function title(on: boolean): CSSProperties {
  return {
    display: 'inline',
    fontWeight: 600,
    fontSize: fs(14.5),
    lineHeight: 1.3,
    color: on ? C.muted : C.textBright,
  }
}

const how: CSSProperties = {
  display: 'block',
  fontSize: fs(13),
  color: C.textSoft,
  marginTop: 5,
  lineHeight: 1.45,
  maxWidth: '64ch',
}

const hint: CSSProperties = {
  display: 'block',
  fontSize: fs(12.5),
  color: C.muted,
  marginTop: 5,
  lineHeight: 1.4,
  maxWidth: '64ch',
}

/** подпись строки: отдельной строкой над текстом, чтобы «что сделать» и «готово, когда» читались с первого взгляда */
const label: CSSProperties = {
  display: 'block',
  fontFamily: MONO,
  fontWeight: 500,
  fontSize: fs(10.5),
  letterSpacing: '.04em',
  textTransform: 'uppercase',
  color: C.dim,
}

const date: CSSProperties = {
  display: 'block',
  fontFamily: MONO,
  fontSize: fs(11),
  color: tint(C.ok, 0.95),
  marginTop: 3,
}
