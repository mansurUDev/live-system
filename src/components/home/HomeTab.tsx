import { useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { useIsMobile } from '../../hooks/useIsMobile'
import { agenda } from '../../logic/agenda'
import { todayHabits } from '../../logic/briefing'
import { money } from '../../logic/currency'
import { isDoneToday, streak } from '../../logic/habits'
import { bookProgress, courseProgress } from '../../logic/library'
import { COUNTED_BLOCKS, englishStreak, roadmapProgress, targetDateKey } from '../../logic/study'
import { daysUntil, fmtD, fmtDayMonth, localDateKey, minuteOf, plural, untilLabel } from '../../logic/time'
import { PLAN_WEEKS, nextTopic, planStart, planWeek, ROADMAP } from '../../roadmap'
import { A } from '../../state/actions'
import { useData } from '../../state/DataProvider'
import { useNow } from '../../state/NowProvider'
import { fs, barFill, barTrack, bigNumber, C, card, DISPLAY, innerCard, MONO, pill, sectionLabel, tint, btnAccent, btnGhost, HERO_SCOPE } from '../../theme'
import type { StudyDay, Tab } from '../../types'
import { BLOCKS } from '../english/blocks'
import { RichText } from '../RichText'
import { BrandIcon } from '../shell/BrandIcon'
import { Icon } from '../shell/Icon'
import { Rings } from '../shell/Rings'

const TITLE_WEIGHT = 'var(--title-weight)' as unknown as number

const EMPTY_DAY: StudyDay = { grammar: false, speak: false, input: false, note: '' }

function greeting(hour: number): string {
  if (hour < 5) return 'Доброй ночи'
  if (hour < 12) return 'Доброе утро'
  if (hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

/**
 * «Сегодня» — главный экран. Одна мысль на карточку: следующая тема пути,
 * английский на сегодня, что продолжить из библиотеки, ближайшие сроки и
 * долги. Всё остальное — в «Ещё».
 */
export function HomeTab({ onGo }: { onGo: (tab: Tab, focus?: string) => void }) {
  const { state, dispatch } = useData()
  const now = useNow()
  const isMobile = useIsMobile()
  const doc = state.doc
  const study = doc.study
  const minute = minuteOf(now)
  const todayKey = localDateKey(now)
  const today = study.english[todayKey] ?? EMPTY_DAY

  const week = study.startedAt ? planWeek(planStart(study.startedAt), now) : 1
  const progress = useMemo(() => roadmapProgress(study.roadmap), [study.roadmap])
  const topic = useMemo(() => nextTopic(study.roadmap, week), [study.roadmap, week])
  const topicPhase = topic ? ROADMAP.find((p) => p.id === topic.phase) : null
  // логотип темы или её группы; у «Замыканий» и «HTTP» его нет — тогда и иконки нет
  const topicLogo = topic ? (topic.brand ?? topic.groupBrand) : null
  const eng = useMemo(() => englishStreak(study.english, now), [study.english, now])
  // сроки меняются медленно — пересчёт раз в минуту
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => agenda(doc, minute * 60000, 30).filter((i) => i.tab !== 'wheel').slice(0, 7), [doc, minute])
  const debts = doc.fin.oneTime.filter((o) => !o.date)
  const habits = todayHabits(doc, 6, now)
  const pinnedIdeas = doc.ideas.filter((i) => i.pinned && !i.done).slice(0, 3)

  const book = [...doc.lib.books].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0]
  const course = doc.lib.courses[0]
  const video = doc.lib.videos[0]

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  const shownPct = useCountUp(pct)
  const shownStreak = useCountUp(eng.current)
  const score = Number(today.grammar) + Number(today.speak) + Number(today.input)
  const target = targetDateKey(study.startedAt)
  const toB2 = target ? Math.max(0, daysUntil(target, now) ?? 0) : null

  const [pop, setPop] = useState<string | null>(null)
  const flash = (id: string) => {
    setPop(id)
    setTimeout(() => setPop((p) => (p === id ? null : p)), 700)
  }

  let i = 0
  const next = () => ({ '--i': i++ }) as CSSProperties

  return (
    <main style={{ maxWidth: 'calc(1060px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      {/* ── приветствие ── */}
      <header className="rise" style={{ ...next(), padding: isMobile ? '16px 2px 14px' : '30px 2px 22px' }}>
        <div style={{ fontFamily: MONO, fontSize: fs(12), color: C.muted, textTransform: 'lowercase' }}>
          {new Date(now).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
        <h1 className="sz-title" style={{ fontFamily: DISPLAY, fontWeight: TITLE_WEIGHT, fontSize: fs(isMobile ? 32 : 44), letterSpacing: 'var(--title-tracking)', lineHeight: 1.06, margin: '6px 0 0', color: C.textBright }}>
          {greeting(new Date(now).getHours())}
        </h1>
        <div style={{ marginTop: 8, fontSize: fs(14), color: C.textSoft, maxWidth: '52ch', lineHeight: 1.5 }}>
          Неделя <b style={{ color: C.accentBright }}>{week}</b> из {PLAN_WEEKS}. Работа найдётся — а навык останется с тобой.
        </div>
      </header>

      {/* ── кольца: путь, английский сегодня, чтение ── */}
      <section
        className="rise"
        style={{ ...next(), ...card({ padding: isMobile ? 16 : 26 }), ...HERO_SCOPE, background: 'var(--hero-bg)', display: 'flex', alignItems: 'center', gap: isMobile ? 16 : 32 }}
      >
        <Rings size={isMobile ? 128 : 204} values={[pct / 100, score / 3, book ? bookProgress(book) / 100 : 0]}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: fs(isMobile ? 26 : 30), color: C.textBright, lineHeight: 1 }}>{shownPct}%</span>
          <span style={{ fontSize: fs(isMobile ? 11.5 : 13), color: C.muted, marginTop: 4 }}>путь</span>
        </Rings>
        <div style={{ flex: 1, minWidth: 0, maxWidth: isMobile ? undefined : 'calc(460px * var(--fs, 1))', display: 'flex', flexDirection: 'column', gap: isMobile ? 12 : 18 }}>
          <RingRow ring={1} label="Путь" value={`${progress.done}/${progress.total}`} sub={topicPhase ? `фаза «${topicPhase.title}»` : 'все фазы пройдены'} onClick={() => onGo('path')} />
          <RingRow
            ring={2}
            label="English"
            value={`${score}/3`}
            sub={eng.current ? `серия ${shownStreak} ${plural(eng.current, 'день', 'дня', 'дней')}` : 'начни серию сегодня'}
            flame={eng.current > 0}
            onClick={() => onGo('english')}
          />
          <RingRow ring={3} label="Чтение" value={book ? `${bookProgress(book)}%` : '—'} sub={book ? book.title : 'добавь книгу'} onClick={() => onGo('books')} />
        </div>
        {!isMobile && (
          <div style={{ marginLeft: 'auto', flex: '0 1 calc(420px * var(--fs, 1))', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <MiniStat label="неделя плана" value={String(week)} sub={`из ${PLAN_WEEKS}`} frac={week / PLAN_WEEKS} />
            <MiniStat
              label="до цели B2"
              value={toB2 === null ? '—' : String(toB2)}
              sub={plural(toB2 ?? 0, 'день', 'дня', 'дней')}
              frac={toB2 === null ? 0 : 1 - toB2 / 365}
            />
          </div>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.15fr 1fr', gap: 12, marginTop: 12, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* ── следующая тема ── */}
          <section className="rise sz-glow" style={{ ...next(), ...card({ padding: 0, overflow: 'hidden' }) }}>
            <div style={{ padding: '16px 18px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sz-label" style={sectionLabel}>Следующая тема</span>
              {topicPhase && (
                <span style={{ ...pill(C.accent), display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Icon name={topicPhase.icon} size={12} fluid stroke={2.2} />
                  {topicPhase.title}
                </span>
              )}
            </div>
            {topic ? (
              <div style={{ padding: '10px 18px 16px' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {topicLogo && <BrandIcon id={topicLogo} size={40} />}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: fs(19), color: C.textBright, lineHeight: 1.25 }}>{topic.title}</div>
                    <div style={{ fontSize: fs(13.5), color: C.textSoft, marginTop: 6, lineHeight: 1.45 }}>
                      {topic.how}
                    </div>
                    <div style={{ fontSize: fs(13), color: C.muted, marginTop: 6, lineHeight: 1.45 }}>
                      Готово, когда: {topic.hint}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <button
                    className={`h-press h-accent${pop === topic.id ? ' ring-out' : ''}`}
                    style={{ ...btnAccent, display: 'inline-flex', alignItems: 'center', gap: 7 }}
                    onClick={() => {
                      flash(topic.id)
                      dispatch(A.toggleRoadmap(topic.id))
                    }}
                  >
                    <Icon name="check" size={16} stroke={2.4} /> Могу объяснить без ИИ
                  </button>
                  <button className="h-press h-ghost" style={btnGhost} onClick={() => onGo('path')}>
                    Весь путь
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '10px 18px 16px', color: C.textSoft }}>Все темы отмечены. Время пересмотреть рынок.</div>
            )}
            <div style={{ ...barTrack, borderRadius: 0, height: 4 }}>
              <div style={{ ...barFill(pct / 100), borderRadius: 0 }} />
            </div>
          </section>

          {/* ── английский сегодня ── */}
          <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="sz-label" style={sectionLabel}>English сегодня</span>
              <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: fs(12.5), color: score >= COUNTED_BLOCKS ? C.ok : C.muted }}>
                {score}/3 {score >= COUNTED_BLOCKS ? '· засчитан' : ''}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
              {BLOCKS.map((b) => {
                const on = today[b.key]
                return (
                  <button
                    key={b.key}
                    role="checkbox"
                    aria-checked={on}
                    className={`h-press${pop === b.key ? ' pop' : ''}`}
                    onClick={() => {
                      if (!on) flash(b.key)
                      dispatch(A.setStudyDay(todayKey, { [b.key]: !on }))
                    }}
                    style={engBtn(on)}
                  >
                    <Icon name={b.icon} size={22} fluid />
                    <span style={{ fontSize: fs(12.5), fontWeight: 600 }}>{b.title}</span>
                    <span style={{ fontFamily: MONO, fontSize: fs(10.5), color: on ? C.accentInk : C.muted }}>{b.time}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* ── продолжить ── */}
          {(book || course || video) && (
            <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
              <div className="sz-label" style={sectionLabel}>Продолжить</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {book && (
                  <ContinueRow
                    color={book.color}
                    kind="книга"
                    title={book.title}
                    sub={book.pageTotal ? `стр. ${book.pageCur} из ${book.pageTotal}` : book.author}
                    frac={bookProgress(book) / 100}
                    onClick={() => onGo('books', book.id)}
                  />
                )}
                {course && (
                  <ContinueRow
                    color={course.color}
                    kind={course.platform || 'курс'}
                    title={course.title}
                    sub={course.pos ? `остановился: ${course.pos}` : `${course.sections.filter((s) => s.done).length} из ${course.sections.length} разделов`}
                    frac={courseProgress(course) / 100}
                    onClick={() => onGo('lib')}
                  />
                )}
                {video && (
                  <ContinueRow
                    color={video.color}
                    kind="видео"
                    title={video.title || video.url}
                    sub={video.channel || 'в очереди'}
                    frac={null}
                    onClick={() => onGo('lib')}
                  />
                )}
              </div>
            </section>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* ── привычки, которые остались ── */}
          {habits.length > 0 && (
            <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
              <div className="sz-label" style={sectionLabel}>Отметить сегодня</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                {habits.map((h) => {
                  const done = isDoneToday(h, now)
                  const s = streak(h, now)
                  return (
                    <div key={h.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <button
                        role="checkbox"
                        aria-checked={done}
                        aria-label={h.name}
                        className={`h-press${pop === h.id ? ' pop ring-out' : ''}`}
                        onClick={() => {
                          if (!done) flash(h.id)
                          dispatch(A.toggleHabit(h.id))
                        }}
                        style={roundBox(done, h.color)}
                      >
                        <Icon name="check" size={16} stroke={2.6} />
                      </button>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                          <span className={done ? 'strike' : undefined} style={{ fontWeight: 600, fontSize: fs(14.5), color: done ? C.muted : C.textBright }}>
                            {h.name}
                          </span>
                          {s > 0 && <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: fs(12), color: C.accent }}><Icon name="flame" size={13} fluid /> {s}</span>}
                        </div>
                        {h.note && (
                          <div style={{ fontSize: fs(13), color: C.muted, marginTop: 3, overflowWrap: 'anywhere' }}>
                            <RichText text={h.note} color={h.color} />
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* ── сроки ── */}
          <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span className="sz-label" style={sectionLabel}>Ближайшие 30 дней</span>
              <button onClick={() => onGo('fin')} style={linkBtn}>
                финансы
              </button>
            </div>
            {items.length === 0 ? (
              <div style={{ ...innerCard({ padding: 12 }), marginTop: 12, fontSize: fs(13.5), color: C.muted }}>
                Сроков нет. Обязательные траты, дни рождения и напоминания появятся здесь сами.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
                {items.map((it) => {
                  const late = it.days < 0
                  const soon = it.days >= 0 && it.days <= 3
                  return (
                    <button key={it.id} className="h-press h-row" onClick={() => onGo(it.tab, it.focus)} style={agendaRow(late, soon)}>
                      <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: it.color, flex: 'none' }} />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: fs(14), color: C.text, overflowWrap: 'anywhere' }}>{it.title}</span>
                        <span style={{ display: 'block', fontSize: fs(12), color: C.muted, marginTop: 1 }}>{it.sub}</span>
                      </span>
                      <span style={{ textAlign: 'right', flex: 'none' }}>
                        <span style={{ display: 'block', fontSize: fs(12.5), color: late ? C.danger : soon ? C.accent : C.textSoft }}>{untilLabel(it.days)}</span>
                        <span style={{ display: 'block', fontFamily: MONO, fontSize: fs(11), color: C.dim, marginTop: 1 }}>{fmtDayMonth(localDateKey(it.at))}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* ── долги ── */}
          {debts.length > 0 && (
            <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
              <div className="sz-label" style={sectionLabel}>Долги и расходы без даты</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
                {debts.map((o) => (
                  <button key={o.id} className="h-press h-row" onClick={() => onGo('fin', o.id)} style={agendaRow(false, false)}>
                    <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: C.danger, flex: 'none' }} />
                    <span style={{ flex: 1, minWidth: 0, fontSize: fs(14), color: C.text }}>{o.name}</span>
                    <span style={{ fontFamily: MONO, fontSize: fs(13), color: C.textSoft }}>{money(o.amount, o.currency)}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ── идеи в приоритете ── */}
          {pinnedIdeas.length > 0 && (
            <section className="rise" style={{ ...next(), ...card({ padding: '16px 18px' }) }}>
              <div className="sz-label" style={sectionLabel}>Идеи со звездой</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
                {pinnedIdeas.map((idea) => (
                  <button key={idea.id} className="h-press h-row" onClick={() => onGo('ideas')} style={agendaRow(false, false)}>
                    <span style={{ color: C.accent, display: 'grid', placeItems: 'center' }}>
                      <Icon name="star" size={16} fluid filled />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: fs(14), color: C.text }}>{idea.title}</span>
                      <span style={{ display: 'block', fontSize: fs(12), color: C.muted }}>
                        {idea.category}
                        {idea.checklist.length ? ` · ${idea.checklist.filter((c) => c.done).length}/${idea.checklist.length}` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="rise" style={{ ...next(), marginTop: 18, textAlign: 'center', fontSize: fs(12), color: C.dim }}>
        старт плана {study.startedAt ? fmtD(planStart(study.startedAt) + 'T00:00:00', now) : 'не задан'}
      </div>
    </main>
  )
}

function MiniStat({ label, value, sub, frac }: { label: string; value: string; sub: string; frac: number }) {
  return (
    <div style={innerCard({ padding: '16px 18px' })}>
      <div className="sz-label" style={sectionLabel}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
        <span style={{ ...bigNumber, fontSize: fs(34) }}>{value}</span>
        <span style={{ fontSize: fs(14), color: C.muted }}>{sub}</span>
      </div>
      <div style={{ ...barTrack, marginTop: 12 }}>
        <div style={barFill(frac)} />
      </div>
    </div>
  )
}

function RingRow({ ring, label, value, sub, onClick, flame }: { ring: 1 | 2 | 3; label: string; value: string; sub: string; onClick: () => void; flame?: boolean }) {
  return (
    <button className="h-press" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: C.text, minWidth: 0 }}>
      <span style={{ width: 12, height: 12, borderRadius: '50%', background: `var(--ring${ring})`, flex: 'none', boxShadow: `0 0 0 4px color-mix(in srgb, var(--ring${ring}) 22%, transparent)` }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: fs(16), color: C.textBright }}>{label}</span>
          {flame && (
            <span className="flame" style={{ color: C.accent, display: 'inline-grid', alignSelf: 'center' }}>
              <Icon name="flame" size={16} />
            </span>
          )}
          <span style={{ marginLeft: 'auto', ...bigNumber, fontSize: fs(19) }}>{value}</span>
        </span>
        <span style={{ display: 'block', fontSize: fs(13.5), color: C.muted, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>
      </span>
    </button>
  )
}

function ContinueRow({ color, kind, title, sub, frac, onClick }: { color: string; kind: ReactNode; title: string; sub: string; frac: number | null; onClick: () => void }) {
  return (
    <button className="h-press h-row" onClick={onClick} style={{ ...agendaRow(false, false), alignItems: 'center' }}>
      <span style={{ width: 36, height: 36, borderRadius: 10, background: tint(color, 0.2), border: `1px solid ${tint(color, 0.5)}`, flex: 'none' }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: fs(11), fontFamily: MONO, color: C.muted, textTransform: 'lowercase' }}>{kind}</span>
        <span style={{ display: 'block', fontSize: fs(14), fontWeight: 600, color: C.textBright, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
        <span style={{ display: 'block', fontSize: fs(12), color: C.muted }}>{sub}</span>
        {frac !== null && (
          <span style={{ ...barTrack, height: 3, marginTop: 6, display: 'block' }}>
            <span style={{ ...barFill(frac, color), display: 'block' }} />
          </span>
        )}
      </span>
      <span style={{ color: C.dim, display: 'grid' }}>
        <Icon name="chevron" size={16} />
      </span>
    </button>
  )
}

const linkBtn: CSSProperties = {
  marginLeft: 'auto',
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: fs(12.5),
  color: C.info,
}

function engBtn(on: boolean): CSSProperties {
  return {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: '12px 6px 10px',
    borderRadius: 'var(--r-row)',
    border: on ? `1.5px solid ${C.accent}` : 'var(--chip-border)',
    boxShadow: on ? 'var(--btn-shadow)' : 'var(--inner-shadow)',
    background: on ? C.accent : C.surface2,
    color: on ? C.accentInk : C.text,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'background .22s, border-color .22s, color .22s, transform .12s',
  }
}

function roundBox(done: boolean, color: string): CSSProperties {
  return {
    width: 30,
    height: 30,
    borderRadius: '50%',
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    border: `2px solid ${done ? color : C.lineStrong}`,
    background: done ? color : 'transparent',
    color: done ? C.bg : 'transparent',
    cursor: 'pointer',
    transition: 'background .2s, border-color .2s',
  }
}

function agendaRow(late: boolean, soon: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'stretch',
    gap: 11,
    width: '100%',
    textAlign: 'left',
    fontFamily: 'inherit',
    cursor: 'pointer',
    padding: '9px 11px',
    borderRadius: 'var(--r-row)',
    background: late ? tint(C.danger, 0.1) : soon ? tint(C.accent, 0.08) : C.surface2,
    border: `1px solid ${late ? tint(C.danger, 0.35) : soon ? tint(C.accent, 0.3) : 'transparent'}`,
    color: C.text,
  }
}
