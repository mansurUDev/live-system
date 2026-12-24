import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { useIsMobile } from '../../hooks/useIsMobile'
import { doneSince, roadmapProgress } from '../../logic/study'
import { fmtDayMonth, localDateKey, plural } from '../../logic/time'
import { ROADMAP, PLAN_WEEKS, isPhaseNow, planStart, planWeek, type RoadmapPhase } from '../../roadmap'
import { A } from '../../state/actions'
import { useData } from '../../state/DataProvider'
import { useNow } from '../../state/NowProvider'
import { useToast } from '../../state/ToastProvider'
import { fs, barFill, barTrack, bigNumber, btnAccent, C, card, MONO, pill, tint } from '../../theme'
import { BrandIcon } from '../shell/BrandIcon'
import { Confetti } from '../shell/Confetti'
import { Icon } from '../shell/Icon'
import { ScreenHeader } from '../shell/ScreenHeader'
import { TopicRow } from './TopicRow'

const COLLAPSED_KEY = 'sz-path-collapsed'

function readCollapsed(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '{}') as Record<string, boolean>
  } catch {
    return {}
  }
}

/**
 * Роадмап: 24 недели до fullstack TypeScript. У фазы — строка «зачем», у темы —
 * «что сделать» и «готово, когда». Отметка ставится, когда тему можно
 * объяснить и написать без ИИ.
 */
export function PathTab() {
  const { state, dispatch } = useData()
  const now = useNow()
  const isMobile = useIsMobile()
  const toast = useToast()
  const study = state.doc.study

  const start = study.startedAt ? planStart(study.startedAt) : ''
  const week = start ? planWeek(start, now) : null
  const progress = useMemo(() => roadmapProgress(study.roadmap), [study.roadmap])
  const shownDone = useCountUp(progress.done)
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  const today = doneSince(study, now - 864e5)

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(readCollapsed)
  const [confetti, setConfetti] = useState<string | null>(null)
  const [popId, setPopId] = useState<string | null>(null)
  const refs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(collapsed))
    } catch {
      /* без хранилища раскрытие проживёт до перезагрузки */
    }
  }, [collapsed])

  const togglePhase = (id: string) => setCollapsed((c) => ({ ...c, [id]: !c[id] }))

  const jump = (id: string) => {
    setCollapsed((c) => ({ ...c, [id]: false }))
    requestAnimationFrame(() => refs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const toggle = (phase: RoadmapPhase, id: string) => {
    const was = !!study.roadmap[id]
    dispatch(A.toggleRoadmap(id))
    if (was) return
    setPopId(id)
    setTimeout(() => setPopId((p) => (p === id ? null : p)), 700)
    const ph = progress.byPhase[phase.id]!
    if (ph.done + 1 === ph.total) {
      setConfetti(phase.id + ':' + Date.now())
      toast(`Фаза «${phase.title}» закрыта целиком`)
    }
  }

  const hideConfetti = useCallback(() => setConfetti(null), [])

  return (
    <main style={{ maxWidth: 'calc(760px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      <ScreenHeader
        title="Путь"
        sub={
          week !== null ? (
            <>
              <span style={{ fontFamily: MONO }}>неделя {week} из {PLAN_WEEKS}</span>
              <span>старт {fmtDayMonth(start)}</span>
            </>
          ) : (
            <button
              className="h-accent h-press"
              style={{ ...btnAccent, padding: '5px 12px', fontSize: fs(12.5) }}
              onClick={() => dispatch(A.startPlan(localDateKey(now)))}
            >
              Начать отсчёт недель
            </button>
          )
        }
      />

      {/* ── сводка ── */}
      <section className="rise" style={{ ...card({ padding: isMobile ? '16px 16px 14px' : '20px 22px 18px' }), '--i': 1 } as CSSProperties}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <span style={bigNumber}>{shownDone}</span>
          <span style={{ fontFamily: MONO, fontSize: fs(13), color: C.muted }}>
            из {progress.total} {plural(progress.total, 'темы', 'тем', 'тем')}
          </span>
          <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: fs(14), color: C.accentBright }}>{pct}%</span>
        </div>
        <div style={{ ...barTrack, marginTop: 12 }}>
          <div style={barFill(progress.done / Math.max(1, progress.total))} />
        </div>
        <div style={{ marginTop: 10, fontSize: fs(13), color: C.muted, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <span>
            за сутки: <b style={{ color: C.text }}>{today}</b>
          </span>
          <span>Галочка — когда можешь объяснить и написать без ИИ</span>
        </div>
      </section>

      {/* ── лента фаз ── */}
      <nav className="no-scrollbar rise" style={{ ...strip, '--i': 2 } as CSSProperties} aria-label="Фазы">
        {ROADMAP.map((p) => {
          const ph = progress.byPhase[p.id]!
          const nowPhase = week !== null && isPhaseNow(p, week)
          const full = ph.total > 0 && ph.done === ph.total
          return (
            <button key={p.id} onClick={() => jump(p.id)} className="h-press h-lift" style={chip(nowPhase, full)}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: fs(13), fontWeight: 600, whiteSpace: 'nowrap' }}>
                <Icon name={p.icon} size={15} fluid />
                {p.title}
              </span>
              <span style={{ fontFamily: MONO, fontSize: fs(11), color: full ? C.ok : C.muted }}>
                {ph.done}/{ph.total}
              </span>
              <span style={{ ...barTrack, height: 3 }}>
                <span style={{ ...barFill(ph.total ? ph.done / ph.total : 0, full ? C.ok : undefined), display: 'block' }} />
              </span>
            </button>
          )
        })}
      </nav>

      {/* ── фазы: линия пути, узел у каждой фазы, заливка — общий прогресс ── */}
      <div style={{ position: 'relative', paddingLeft: isMobile ? 26 : 34 }}>
        <div aria-hidden="true" style={{ position: 'absolute', left: isMobile ? 9 : 13, top: 30, bottom: 30, width: 3, borderRadius: 3, background: 'var(--bar-track)', overflow: 'hidden' }}>
          <div style={{ height: `${pct}%`, background: 'var(--bar-fill)', transition: 'height 1.2s var(--ease)' }} />
        </div>
      {ROADMAP.map((p, pi) => {
        const ph = progress.byPhase[p.id]!
        const nowPhase = week !== null && isPhaseNow(p, week)
        const full = ph.total > 0 && ph.done === ph.total
        const closed = !!collapsed[p.id]
        return (
          <section
            key={p.id}
            ref={(el) => {
              refs.current[p.id] = el
            }}
            className="rise"
            style={{ marginTop: 16, scrollMarginTop: 72, position: 'relative', '--i': 3 + pi } as CSSProperties}
          >
            <span aria-hidden="true" style={node(nowPhase, full, isMobile)} />
            <button
              onClick={() => togglePhase(p.id)}
              aria-expanded={!closed}
              className="h-lift"
              style={{ ...card({ padding: 12 }), ...phaseHead, borderColor: nowPhase ? tint(C.accent, 0.5) : C.line }}
            >
              <span style={{ ...phaseIco, background: full ? tint(C.ok, 0.18) : nowPhase ? tint(C.accent, 0.18) : C.surface2, color: full ? C.ok : nowPhase ? C.accentBright : C.textSoft }}>
                <Icon name={p.icon} size={22} />
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontWeight: 700, fontSize: fs(16), color: C.textBright }}>
                  {p.title}
                  {nowPhase && <span style={pill(C.accent)}>сейчас</span>}
                  {full && <span style={pill(C.ok)}>готово</span>}
                </span>
                <span style={{ display: 'block', fontFamily: MONO, fontSize: fs(12), color: C.muted, marginTop: 3 }}>{p.when}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontFamily: MONO, fontSize: fs(13), color: C.muted }}>
                  {ph.done}/{ph.total}
                </span>
                <span style={{ color: C.dim, display: 'grid', transition: 'transform .22s', transform: closed ? 'rotate(0deg)' : 'rotate(90deg)' }}>
                  <Icon name="chevron" size={18} />
                </span>
              </span>
            </button>
            <div style={{ ...barTrack, margin: '8px 12px 0', height: 4 }}>
              <div style={barFill(ph.total ? ph.done / ph.total : 0, full ? C.ok : undefined)} />
            </div>

            {!closed && (
              <div className="screen-in" style={{ paddingTop: 6 }}>
                <p style={goal}>{p.goal}</p>
                {p.groups.map((g) => (
                  <div key={g.name} style={{ marginTop: 14 }}>
                    <div style={groupName}>
                      {g.brand && <BrandIcon id={g.brand} size={20} />}
                      {g.name}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {g.items.map((t) => (
                        <TopicRow
                          key={t.id}
                          topic={t}
                          doneAt={study.roadmap[t.id] ?? null}
                          pop={popId === t.id}
                          slot={g.items.some((x) => x.brand !== null)}
                          onToggle={() => toggle(p, t.id)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
      </div>

      {confetti && <Confetti seed={confetti} onDone={hideConfetti} />}
    </main>
  )
}

const goal: CSSProperties = {
  margin: '8px 12px 0',
  fontSize: fs(13.5),
  lineHeight: 1.45,
  color: C.textSoft,
  maxWidth: '64ch',
}

const strip: CSSProperties = {
  display: 'flex',
  gap: 8,
  overflowX: 'auto',
  WebkitOverflowScrolling: 'touch',
  padding: '14px 0 4px',
}

function chip(now: boolean, full: boolean): CSSProperties {
  return {
    flex: '0 0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    minWidth: 104,
    padding: '9px 11px',
    borderRadius: 14,
    border: `1px solid ${now ? tint(C.accent, 0.55) : full ? tint(C.ok, 0.45) : C.line}`,
    background: C.surface,
    color: C.text,
    textAlign: 'left',
    cursor: 'pointer',
  }
}

const phaseHead: CSSProperties = {
  width: '100%',
  display: 'grid',
  gridTemplateColumns: '42px 1fr auto',
  alignItems: 'center',
  gap: 12,
  textAlign: 'left',
  cursor: 'pointer',
  color: C.text,
}

const phaseIco: CSSProperties = {
  width: 42,
  height: 42,
  borderRadius: 12,
  display: 'grid',
  placeItems: 'center',
  fontSize: fs(22),
  transition: 'background .3s',
}

const groupName: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: fs(11),
  fontWeight: 700,
  letterSpacing: '.08em',
  textTransform: 'uppercase',
  color: C.muted,
  padding: '0 4px 6px',
}

function node(now: boolean, full: boolean, mobile: boolean): CSSProperties {
  const size = mobile ? 16 : 18
  return {
    position: 'absolute',
    left: mobile ? -23.5 : -28.5,
    top: 24,
    width: size,
    height: size,
    borderRadius: '50%',
    boxSizing: 'border-box',
    background: full ? C.ok : now ? C.accent : 'var(--surface3)',
    border: '3px solid var(--bg)',
    animation: now ? 'nodePulse 2.2s ease-out infinite' : undefined,
    zIndex: 1,
  }
}
