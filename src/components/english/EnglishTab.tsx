import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { useIsMobile } from '../../hooks/useIsMobile'
import { COUNTED_BLOCKS, calendarWeeks, countedDays, englishStreak, targetDateKey, weekCells, type DayCell } from '../../logic/study'
import { fmtD, localDateKey, plural } from '../../logic/time'
import { A } from '../../state/actions'
import { useData } from '../../state/DataProvider'
import { useNow } from '../../state/NowProvider'
import { useToast } from '../../state/ToastProvider'
import { fs, bigNumber, btnAccent, btnDeleteConfirm, btnDeleteLink, btnCancelSm, C, card, innerCard, input, MONO, sectionLabel, tint } from '../../theme'
import type { StudyDay } from '../../types'
import { LevelModal } from '../modals/LevelModal'
import { Icon } from '../shell/Icon'
import { ScreenHeader } from '../shell/ScreenHeader'
import { BLOCKS, cellColor, type BlockKey } from './blocks'
import { MAX_STUDY_NOTE } from '../../constants'

const EMPTY_DAY: StudyDay = { grammar: false, speak: false, input: false, note: '' }

/**
 * Английский: три блока на день, серия, календарь занятий и замеры уровня.
 * Цель — B2 через год после старта плана: на нём проходят созвоны и
 * собеседования, а премия к зарплате начинается уже с B1.
 */
export function EnglishTab() {
  const { state, dispatch } = useData()
  const now = useNow()
  const isMobile = useIsMobile()
  const toast = useToast()
  const study = state.doc.study
  const todayKey = localDateKey(now)
  const today = study.english[todayKey] ?? EMPTY_DAY

  const streak = useMemo(() => englishStreak(study.english, now), [study.english, now])
  const total = useMemo(() => countedDays(study.english), [study.english])
  const week = useMemo(() => weekCells(study.english, now), [study.english, now])
  const calendar = useMemo(() => calendarWeeks(study.english, now, isMobile ? 10 : 16), [study.english, now, isMobile])
  const shownStreak = useCountUp(streak.current)
  const target = targetDateKey(study.startedAt)

  const [note, setNote] = useState<string | null>(null)
  const [levelOpen, setLevelOpen] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [popKey, setPopKey] = useState<BlockKey | null>(null)

  const toggleBlock = (key: BlockKey) => {
    const next = !today[key]
    dispatch(A.setStudyDay(todayKey, { [key]: next }))
    if (!next) return
    setPopKey(key)
    setTimeout(() => setPopKey((p) => (p === key ? null : p)), 700)
    const score = Number(today.grammar) + Number(today.speak) + Number(today.input) + 1
    if (score === COUNTED_BLOCKS) toast('День засчитан — серия растёт')
    if (score === 3) toast('Все три блока. Так и до B2 недалеко')
  }

  const saveNote = () => {
    if (note === null) return
    dispatch(A.setStudyDay(todayKey, { note: note.trim().slice(0, MAX_STUDY_NOTE) }))
    setNote(null)
  }

  return (
    <main style={{ maxWidth: 'calc(760px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      <ScreenHeader
        title="English"
        sub={
          target ? (
            <span>
              цель — <b style={{ color: C.text }}>B2</b> к {fmtD(target + 'T00:00:00', now)}
            </span>
          ) : (
            <span>цель — B2 за год: созвоны и собеседования без переводчика</span>
          )
        }
      />

      {/* ── сегодня ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? 14 : 18 }), '--i': 1 } as CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <div className="sz-label" style={sectionLabel}>Сегодня</div>
          <div style={{ fontFamily: MONO, fontSize: fs(12), color: C.muted }}>{fmtD(now)}</div>
          {!isMobile && (
            <div style={{ marginLeft: 'auto', fontSize: fs(12.5), color: C.muted }}>
              день засчитан от {COUNTED_BLOCKS} блоков
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          {BLOCKS.map((b) => {
            const on = today[b.key]
            return (
              <button key={b.key} role="checkbox" aria-checked={on} onClick={() => toggleBlock(b.key)} className="h-press h-lift" style={blockRow(on)}>
                <span style={blockIco(on)}>
                  <Icon name={b.icon} size={22} fluid />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: fs(15), color: on ? C.accentBright : C.textBright }}>{b.title}</span>
                    <span style={{ fontFamily: MONO, fontSize: fs(11.5), color: C.muted }}>{b.time}</span>
                  </span>
                  <span style={{ display: 'block', fontSize: fs(12.5), color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{b.text}</span>
                </span>
                <span className={popKey === b.key ? 'pop ring-out' : undefined} style={box(on)}>
                  <Icon name="check" size={15} stroke={2.6} />
                </span>
              </button>
            )
          })}
        </div>
        <textarea
          value={note ?? today.note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={saveNote}
          placeholder={isMobile ? `Что нового понял? День засчитан от ${COUNTED_BLOCKS} блоков` : 'Что нового понял сегодня — одна мысль'}
          maxLength={MAX_STUDY_NOTE}
          rows={2}
          style={{ ...input, marginTop: 10, resize: 'vertical', minHeight: 44, fontSize: fs(14) }}
        />
      </section>

      {/* ── серия и неделя ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? 14 : 18 }), marginTop: 12, '--i': 2 } as CSSProperties}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <Stat label="серия" value={shownStreak} unit={plural(streak.current, 'день', 'дня', 'дней')} flame={streak.current > 0} />
          <Stat label="рекорд" value={streak.best} unit={plural(streak.best, 'день', 'дня', 'дней')} />
          <Stat label="всего" value={total} unit={plural(total, 'день', 'дня', 'дней')} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginTop: 16 }}>
          {week.map((c) => (
            <WeekCell key={c.key} cell={c} />
          ))}
        </div>
      </section>

      {/* ── календарь ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? 14 : 18 }), marginTop: 12, '--i': 3 } as CSSProperties}>
        <div className="sz-label" style={sectionLabel}>Календарь занятий</div>
        <div style={{ display: 'flex', gap: 4, marginTop: 12, justifyContent: 'space-between' }}>
          {calendar.map((w, wi) => (
            <div key={w[0]!.key} style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
              {w.map((c, di) => (
                <span
                  key={c.key}
                  title={c.key + (c.score ? ` · ${c.score} из 3` : '')}
                  className="rise"
                  style={{
                    aspectRatio: '1',
                    borderRadius: 4,
                    background: c.future ? 'transparent' : cellColor(c.score),
                    border: c.future ? `1px dashed ${C.line}` : c.today ? `1px solid ${C.textSoft}` : '1px solid transparent',
                    boxSizing: 'border-box',
                    animationDelay: `${(wi * 7 + di) * 6}ms`,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, fontSize: fs(11.5), color: C.muted, flexWrap: 'wrap' }}>
          <span>меньше</span>
          {[0, 1, 2, 3].map((s) => (
            <span key={s} style={{ width: 12, height: 12, borderRadius: 3, background: cellColor(s), display: 'inline-block' }} />
          ))}
          <span>больше</span>
          <span style={{ marginLeft: 'auto' }}>неделя — столбик, понедельник сверху</span>
        </div>
      </section>

      {/* ── замеры уровня ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? 14 : 18 }), marginTop: 12, '--i': 4 } as CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div>
            <div className="sz-label" style={sectionLabel}>Замеры уровня</div>
            <div style={{ fontSize: fs(12.5), color: C.muted, marginTop: 3 }}>раз в квартал: EF SET, пробный созвон, письмо заказчику</div>
          </div>
          <button className="h-accent h-press" style={{ ...btnAccent, marginLeft: 'auto', padding: '7px 13px', fontSize: fs(13) }} onClick={() => setLevelOpen(true)}>
            + Замер
          </button>
        </div>
        {study.levels.length === 0 ? (
          <div style={{ ...innerCard({ padding: 14 }), marginTop: 12, fontSize: fs(13.5), color: C.muted }}>
            Первый замер лучше сделать сейчас — от него будет видно движение. Бесплатный EF SET занимает 50 минут.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            {study.levels.map((l) => (
              <div key={l.id} style={levelRow}>
                <span style={{ fontFamily: MONO, fontSize: fs(12), color: C.muted, flex: 'none' }}>{fmtD(l.d + 'T00:00:00', now)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, color: C.textBright }}>{l.result}</span>
                  <span style={{ color: C.muted }}> · {l.test}</span>
                </span>
                {confirmId === l.id ? (
                  <span style={{ display: 'flex', gap: 6 }}>
                    <button style={btnDeleteConfirm} onClick={() => { dispatch(A.deleteLevel(l.id)); setConfirmId(null) }}>
                      Удалить
                    </button>
                    <button style={btnCancelSm} onClick={() => setConfirmId(null)}>
                      Нет
                    </button>
                  </span>
                ) : (
                  <button style={btnDeleteLink} onClick={() => setConfirmId(l.id)}>
                    убрать
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── как заниматься ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? 14 : 18 }), marginTop: 12, '--i': 5 } as CSSProperties}>
        <div className="sz-label" style={sectionLabel}>Как это работает</div>
        <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: fs(13.5), color: C.textSoft, lineHeight: 1.55 }}>
          <li>Два часа в день это около 700 часов в год: B1 через полгода, B2 через год.</li>
          <li>Документация React и Next — только на английском. Коммиты и README — тоже.</li>
          <li>С четвёртого месяца — один-два созвона в неделю: рассказать про свой проект.</li>
          <li>Раз в три месяца — замер уровня, чтобы видеть движение, а не ощущать его.</li>
        </ul>
      </section>

      {levelOpen && <LevelModal today={todayKey} onClose={() => setLevelOpen(false)} />}
    </main>
  )
}

function Stat({ label, value, unit, flame }: { label: string; value: number; unit: string; flame?: boolean }) {
  return (
    <div style={innerCard({ padding: '12px 12px 10px' })}>
      <div className="sz-label" style={{ ...sectionLabel, fontSize: fs(10.5) }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
        <span style={{ ...bigNumber, fontSize: fs(26) }}>{value}</span>
        <span style={{ fontSize: fs(12), color: C.muted }}>{unit}</span>
        {flame && (
          <span className="flame" style={{ marginLeft: 'auto', color: C.accent, display: 'grid' }}>
            <Icon name="flame" size={20} />
          </span>
        )}
      </div>
    </div>
  )
}

const DOW = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']

function WeekCell({ cell }: { cell: DayCell }) {
  const d = new Date(cell.key + 'T00:00:00')
  const dow = DOW[(d.getDay() + 6) % 7]
  const counted = cell.score >= COUNTED_BLOCKS
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: cellColor(cell.score),
          border: cell.today ? `2px solid ${C.textSoft}` : '2px solid transparent',
          color: counted ? C.accentInk : C.muted,
          fontFamily: MONO,
          fontSize: fs(11.5),
          fontWeight: 700,
          transition: 'background .3s',
        }}
      >
        {cell.score || ''}
      </span>
      <span style={{ fontSize: fs(10.5), color: cell.today ? C.text : C.dim, fontFamily: MONO }}>{dow}</span>
    </div>
  )
}

function blockRow(on: boolean): CSSProperties {
  return {
    width: '100%',
    display: 'grid',
    gridTemplateColumns: '40px 1fr 24px',
    alignItems: 'center',
    gap: 12,
    padding: '10px 12px',
    background: on ? tint(C.accent, 0.1) : C.surface2,
    border: on ? `1.5px solid ${tint(C.accent, 0.55)}` : 'var(--inner-border)',
    boxShadow: 'var(--inner-shadow)',
    borderRadius: 'var(--r-row)',
    textAlign: 'left',
    cursor: 'pointer',
    color: C.text,
    transition: 'background .2s, border-color .2s, transform .12s',
  }
}

function blockIco(on: boolean): CSSProperties {
  return {
    width: 40,
    height: 40,
    borderRadius: 11,
    display: 'grid',
    placeItems: 'center',
    fontSize: fs(20),
    background: on ? tint(C.accent, 0.18) : C.surface3,
    transition: 'background .2s',
  }
}

function box(on: boolean): CSSProperties {
  return {
    width: 24,
    height: 24,
    borderRadius: 'var(--check-radius)',
    border: `var(--check-border) solid ${on ? C.accent : C.lineStrong}`,
    background: on ? C.accent : 'transparent',
    color: on ? C.accentInk : 'transparent',
    display: 'grid',
    placeItems: 'center',
    transition: 'background .18s, border-color .18s',
  }
}

const levelRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '9px 12px',
  borderRadius: 12,
  background: C.surface2,
  fontSize: fs(14),
}
