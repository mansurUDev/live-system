import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { useAmbientKind, reducedMotion } from '../../hooks/useAmbientKind'
import { useIsMobile } from '../../hooks/useIsMobile'
import { AMBIENT_LABEL, type Ambient } from '../../logic/season'
import { useToast } from '../../state/ToastProvider'
import { loadAllThemeFonts, lookVars, setDisplay, TEXT_STEPS, THEME_GROUPS, THEMES, useDisplay, type Look } from '../../themes'
import { barFill, barTrack, btnAccent, C, card, fs, HERO_SCOPE, LABEL, sectionLabel } from '../../theme'
import { Icon } from '../shell/Icon'
import { Rings } from '../shell/Rings'
import { Switch } from '../shell/Switch'

const TITLE_WEIGHT = 'var(--title-weight)' as unknown as number

/**
 * «Оформление»: размер текста и выбор темы. Своя страница, а не блок в «Ещё»:
 * два десятка превью загораживали разделы — до «Привычек» с телефона
 * приходилось долго листать.
 *
 * Превью темы — не картинка, а настоящие карточка, кнопка, кольца и полоса
 * прогресса, отрисованные переменными этой темы.
 */
export function LooksTab() {
  const isMobile = useIsMobile()
  const toast = useToast()
  const display = useDisplay()
  const kind = useAmbientKind()

  useEffect(() => {
    loadAllThemeFonts()
  }, [])

  const pick = (look: Look) => {
    if (look.id === display.themeId) return
    setDisplay({ themeId: look.id })
    toast(`Оформление «${look.name}»`)
  }

  return (
    <main style={{ maxWidth: 'calc(1000px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      {/* текст — первым: это три строки, а до них не должно быть двух десятков превью */}
      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '4px 4px 12px' }}>
        Текст и движение
      </div>
      <section className="rise" style={card({ padding: isMobile ? 16 : 20 })}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 700, fontSize: fs(17), color: C.textBright }}>Размер текста</div>
            <div style={{ fontSize: fs(14), color: C.muted, marginTop: 3 }}>Читать тяжело — сделай крупнее. Меняется сразу везде.</div>
          </div>
          <div role="radiogroup" aria-label="Размер текста" style={segWrap}>
            {TEXT_STEPS.map((s) => {
              const on = display.text === s.id
              return (
                <button key={s.id} role="radio" aria-checked={on} title={s.hint} className="h-press" onClick={() => setDisplay({ text: s.id })} style={seg(on)}>
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>
        <div style={sep} />
        <SwitchRow
          title="Подстраивать под экран"
          hint="на большом мониторе текст и колонки становятся крупнее"
          on={display.auto}
          onChange={(v) => setDisplay({ auto: v })}
        />
        <div style={sep} />
        <SwitchRow
          title="Спокойный фон"
          hint="без плывущих пятен, бегущих рамок и подсветки под курсором"
          on={display.calm}
          onChange={(v) => setDisplay({ calm: v })}
        />
        <div style={sep} />
        <SwitchRow
          title="Погода за окном"
          hint={weatherHint(kind)}
          on={display.season}
          onChange={(v) => setDisplay({ season: v })}
        />
      </section>

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '28px 4px 4px' }}>
        Темы · {THEMES.length}
      </div>
      {THEME_GROUPS.map((g) => (
        <section key={g.title} style={{ marginTop: 14 }}>
          <div style={{ fontWeight: 700, fontSize: fs(15), color: C.textSoft, margin: '0 4px 10px' }}>{g.title}</div>
          <div
            role="radiogroup"
            aria-label={g.title}
            style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(auto-fill, minmax(min(100%, calc(240px * var(--fs, 1))), 1fr))', gap: isMobile ? 10 : 14 }}
          >
            {g.looks.map((t) => (
              <LookCard key={t.id} look={t} on={t.id === display.themeId} index={THEMES.indexOf(t)} onPick={() => pick(t)} />
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}

/** Карточка темы: живое превью в переменных этой темы, под ним название */
function LookCard({ look, on, index, onPick }: { look: Look; on: boolean; index: number; onPick: () => void }) {
  const vars = lookVars(look) as CSSProperties
  return (
    <button
      role="radio"
      aria-checked={on}
      data-look-id={look.id}
      onClick={onPick}
      className="rise h-press h-lift"
      style={
        {
          ...card({ padding: 7 }),
          '--i': index,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          cursor: 'pointer',
          color: C.text,
          fontFamily: 'inherit',
          outline: `3px solid ${on ? 'var(--accent)' : 'transparent'}`,
          outlineOffset: 2,
        } as CSSProperties
      }
    >
      <span className="sz-preview" style={{ ...vars, ...preview }}>
        <span aria-hidden="true" style={blob} />
        <span style={{ ...HERO_SCOPE, position: 'relative', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--hero-bg)', borderRadius: 'var(--r-row)', padding: 6, margin: -2 }}>
          <span className="sz-preview-rings" style={{ display: 'grid', flex: 'none' }}>
            <Rings size={48} stroke={5} values={[0.64, 0.67, 0.38]} />
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <span className="sz-title" style={{ display: 'block', fontFamily: 'var(--font-display)', fontWeight: TITLE_WEIGHT, fontSize: fs(17), letterSpacing: 'var(--title-tracking)', color: 'var(--text-bright)', lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Сегодня
            </span>
            <span className={LABEL} style={{ ...sectionLabel, display: 'block', marginTop: 5 }}>
              путь 64%
            </span>
          </span>
        </span>
        <span style={{ ...card({ padding: '8px 10px' }), position: 'relative', marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 19, height: 19, flex: 'none', borderRadius: 'var(--check-radius)', background: 'var(--accent)', color: 'var(--accent-ink)', display: 'grid', placeItems: 'center' }}>
            <Icon name="check" size={12} stroke={3} />
          </span>
          <span style={{ flex: 1, minWidth: 0, fontSize: fs(13), fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Flexbox и Grid</span>
          <span className="sz-preview-btn" style={{ ...btnAccent, fontSize: fs(12), padding: '4px 10px' }}>Готово</span>
        </span>
        <span style={{ ...barTrack, display: 'block', position: 'relative', marginTop: 11 }}>
          <span style={{ ...barFill(0.62), display: 'block' }} />
        </span>
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '11px 6px 2px' }}>
        <span style={{ fontWeight: 800, fontSize: fs(16), color: C.textBright }}>{look.name}</span>
        {on && (
          <span style={{ marginLeft: 'auto', color: C.accent, display: 'grid' }}>
            <Icon name="check" size={18} stroke={2.6} />
          </span>
        )}
      </span>
      <span style={{ fontSize: fs(13), color: C.muted, padding: '2px 6px 5px', lineHeight: 1.35 }}>{look.mood}</span>
    </button>
  )
}

/**
 * Подсказка под переключателем заодно отвечает на вопрос «почему ничего не
 * происходит»: системное «уменьшение движения» гасит сцену молча.
 */
function weatherHint(kind: Ambient | null): string {
  if (reducedMotion()) return 'сейчас выключено системной настройкой «Уменьшить движение»'
  if (!kind) return 'снег зимой, дождь в дождь, листопад осенью — по календарю и прогнозу'
  return `сейчас за окном ${AMBIENT_LABEL[kind]}; зимой снег идёт всегда, и из него лепятся снеговики`
}

function SwitchRow({ title, hint, on, onChange }: { title: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: fs(17), color: C.textBright }}>{title}</div>
        <div style={{ fontSize: fs(14), color: C.muted, marginTop: 3 }}>{hint}</div>
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  )
}

const preview: CSSProperties = {
  display: 'block',
  position: 'relative',
  overflow: 'hidden',
  borderRadius: 'calc(var(--r-card) - 3px)',
  background: 'var(--bg-pattern)',
  color: 'var(--text)',
  fontFamily: 'var(--font-body)',
  padding: 12,
}

const blob: CSSProperties = {
  position: 'absolute',
  width: 170,
  height: 170,
  right: -60,
  top: -70,
  borderRadius: '50%',
  background: 'var(--bg-a)',
  filter: 'blur(26px)',
  opacity: 'var(--bg-opacity)',
}

const segWrap: CSSProperties = {
  display: 'inline-flex',
  padding: 3,
  gap: 3,
  borderRadius: 'var(--r-chip)',
  background: 'var(--chip-bg)',
  border: 'var(--chip-border)',
}

function seg(on: boolean): CSSProperties {
  return {
    fontFamily: 'inherit',
    minWidth: 52,
    padding: '8px 12px',
    border: 'none',
    borderRadius: 'var(--r-chip)',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: fs(15),
    background: on ? 'var(--btn-bg)' : 'transparent',
    color: on ? 'var(--btn-ink)' : C.text,
    transition: 'background .2s, color .2s',
  }
}

const sep: CSSProperties = { height: 1, background: C.line, margin: '14px 0' }
