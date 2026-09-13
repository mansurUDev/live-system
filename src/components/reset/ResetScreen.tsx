import { useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useIsMobile } from '../../hooks/useIsMobile'
import { defaultResetChoice } from '../../logic/reset'
import { localDateKey, plural } from '../../logic/time'
import { A } from '../../state/actions'
import { useAuth } from '../../state/AuthProvider'
import { useData } from '../../state/DataProvider'
import { backupCurrent } from '../../state/storage'
import { useToast } from '../../state/ToastProvider'
import { fs, btnAccent, btnGhost, C, card, DISPLAY, innerCard, MONO, sectionLabel, tint } from '../../theme'
import { Icon } from '../shell/Icon'

/**
 * «Начать заново». Режим жизни сменился — колесо, привычки и планка дохода
 * про прошлую жизнь. Здесь человек сам выбирает, что сбросить; обязательные
 * траты, долги, дни рождения, напоминания, библиотека и идеи не трогаются, и
 * это сказано явно. Перед сбросом копия документа кладётся в браузер, а в
 * облаке остаётся история версий.
 */
export function ResetScreen({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useData()
  const { code } = useAuth()
  const toast = useToast()
  const isMobile = useIsMobile()
  const doc = state.doc

  const [initial] = useState(() => defaultResetChoice(doc))
  const [wheel, setWheel] = useState(initial.wheel)
  const [finance, setFinance] = useState(initial.finance)
  const [keep, setKeep] = useState<Set<string>>(() => new Set(initial.habitsKeep))

  const toggleKeep = (id: string) =>
    setKeep((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const dropHabits = doc.habits.length - keep.size

  const apply = () => {
    backupCurrent(code)
    dispatch(A.resetModules({ wheel, habitsKeep: doc.habits.length ? [...keep] : null, finance }))
    if (!doc.study.startedAt) dispatch(A.startPlan(localDateKey(Date.now())))
    toast('Начали заново. Откатиться можно в «Ещё» → «История версий»')
    onClose()
  }

  const skip = () => {
    if (!doc.study.startedAt) dispatch(A.startPlan(localDateKey(Date.now())))
    onClose()
  }

  const untouched: [string, number][] = [
    ['обязательные траты', doc.fin.mandatory.length],
    ['долги и запланированные (дни рождения)', doc.fin.oneTime.length],
    ['напоминания', doc.reminders.length],
    ['книги', doc.lib.books.length],
    ['курсы и видео', doc.lib.courses.length + doc.lib.videos.length],
    ['«Смотреть»', doc.lib.shows.length],
    ['идеи', doc.ideas.length],
    ['записи трекера', doc.entries.length],
  ]

  return createPortal(
    <div style={overlay}>
      <div className="screen-in" style={{ ...panel, padding: isMobile ? '22px 16px 18px' : '30px 30px 24px' }}>
        <div style={{ fontFamily: MONO, fontSize: fs(12), color: C.accent }}>новый этап</div>
        <h2 style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: fs(isMobile ? 24 : 30), letterSpacing: '-.02em', margin: '6px 0 0', color: C.textBright, lineHeight: 1.15 }}>
          Начать заново
        </h2>
        <p style={{ fontSize: fs(14.5), color: C.textSoft, lineHeight: 1.55, margin: '10px 0 0', maxWidth: '56ch' }}>
          Режим сменился — и это нормально. Сбросим то, что было про прошлый ритм, и оставим главное: путь, английский,
          библиотеку и важные даты.
        </p>

        <div className="sz-label" style={{ ...sectionLabel, marginTop: 22 }}>Сбросить</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
          <Toggle
            on={wheel}
            onClick={() => setWheel((v) => !v)}
            title="Колесо"
            sub={doc.sectors.length ? `${doc.sectors.length} ${plural(doc.sectors.length, 'цель', 'цели', 'целей')} и снимки по дням; архив останется` : 'пусто'}
            disabled={!doc.sectors.length}
          />
          <Toggle
            on={finance}
            onClick={() => setFinance((v) => !v)}
            title="Планка дохода и суммы"
            sub="цель в месяц, получено, на руках, запас, история месяцев"
          />
        </div>

        {doc.habits.length > 0 && (
          <>
            <div className="sz-label" style={{ ...sectionLabel, marginTop: 20 }}>
              Привычки — отметь, какие оставить
              <span style={{ marginLeft: 8, fontFamily: MONO, letterSpacing: 0, textTransform: 'none', color: dropHabits ? C.danger : C.muted }}>
                уйдёт {dropHabits}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {doc.habits.map((h) => {
                const on = keep.has(h.id)
                return (
                  <button key={h.id} role="checkbox" aria-checked={on} onClick={() => toggleKeep(h.id)} className="h-press" style={habitRow(on)}>
                    <span style={box(on)}>
                      <Icon name="check" size={14} stroke={2.6} />
                    </span>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: h.color, flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: fs(14), fontWeight: 600, color: on ? C.textBright : C.muted }}>{h.name}</span>
                      {h.note && <span style={{ display: 'block', fontSize: fs(12), color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.note}</span>}
                    </span>
                    <span style={{ fontSize: fs(12), color: on ? C.ok : C.dim }}>{on ? 'оставить' : 'сбросить'}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        <div className="sz-label" style={{ ...sectionLabel, marginTop: 20 }}>Не трогается никогда</div>
        <div style={{ ...innerCard({ padding: '10px 12px' }), marginTop: 10, display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '4px 16px' }}>
          {untouched.map(([label, n]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: fs(13), color: C.textSoft }}>
              <span style={{ color: C.ok, display: 'grid' }}>
                <Icon name="check" size={14} stroke={2.4} />
              </span>
              <span style={{ flex: 1 }}>{label}</span>
              <span style={{ fontFamily: MONO, color: C.muted }}>{n}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 9, marginTop: 22, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button className="h-ghost h-press" style={btnGhost} onClick={skip}>
            Пропустить
          </button>
          <button className="h-accent h-press" style={{ ...btnAccent, padding: '10px 20px' }} onClick={apply}>
            Сбросить и начать
          </button>
        </div>
        <div style={{ fontSize: fs(12), color: C.dim, marginTop: 12, textAlign: 'right' }}>
          Копия текущих данных сохранится в браузере, откат — через «История версий».
        </div>
      </div>
    </div>,
    document.body,
  )
}

function Toggle({ on, onClick, title, sub, disabled }: { on: boolean; onClick: () => void; title: string; sub: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className="h-press" style={{ ...habitRow(on), opacity: disabled ? 0.5 : 1, cursor: disabled ? 'default' : 'pointer' }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: fs(14.5), fontWeight: 600, color: C.textBright }}>{title}</span>
        <span style={{ display: 'block', fontSize: fs(12.5), color: C.muted, marginTop: 2 }}>{sub}</span>
      </span>
      <span style={track(on)}>
        <span style={knob(on)} />
      </span>
    </button>
  )
}

const overlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 90,
  background: 'color-mix(in srgb, var(--bg) 82%, transparent)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  overflowY: 'auto',
  padding: 'calc(16px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom))',
  boxSizing: 'border-box',
  animation: 'fadeSwap .2s ease',
}

const panel: CSSProperties = {
  ...card(),
  maxWidth: 640,
  margin: '0 auto',
  boxSizing: 'border-box',
}

function habitRow(on: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    padding: '10px 12px',
    borderRadius: 12,
    background: on ? C.surface2 : C.surface,
    border: `1px solid ${on ? C.lineStrong : C.line}`,
    textAlign: 'left',
    cursor: 'pointer',
    fontFamily: 'inherit',
    color: C.text,
    transition: 'background .2s, border-color .2s',
  }
}

function box(on: boolean): CSSProperties {
  return {
    width: 22,
    height: 22,
    borderRadius: 'var(--check-radius)',
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    border: `2px solid ${on ? C.ok : C.lineStrong}`,
    background: on ? C.ok : 'transparent',
    color: on ? C.bg : 'transparent',
    transition: 'background .18s, border-color .18s',
  }
}

function track(on: boolean): CSSProperties {
  return {
    width: 42,
    height: 24,
    borderRadius: 999,
    background: on ? tint(C.danger, 0.85) : C.surface3,
    position: 'relative',
    flex: 'none',
    transition: 'background .2s',
  }
}

function knob(on: boolean): CSSProperties {
  return {
    position: 'absolute',
    top: 3,
    left: on ? 21 : 3,
    width: 18,
    height: 18,
    borderRadius: '50%',
    background: '#F4F2ED',
    transition: 'left .22s cubic-bezier(.3,.8,.3,1.2)',
  }
}
