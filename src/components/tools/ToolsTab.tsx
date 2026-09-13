import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { askDevices } from '../../devices'
import { useIsMobile } from '../../hooks/useIsMobile'
import { plural } from '../../logic/time'
import { TOOLS } from '../../nav'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import type { SyncState } from '../../state/useCloudSync'
import { loadAllThemeFonts, lookVars, setDisplay, TEXT_STEPS, THEME_GROUPS, THEMES, useDisplay, type Look } from '../../themes'
import { barFill, barTrack, btnAccent, C, card, fs, HERO_SCOPE, LABEL, MONO, sectionLabel, tint } from '../../theme'
import type { Tab } from '../../types'
import { askInstallHelp } from '../InstallPrompt'
import { Icon } from '../shell/Icon'
import { Rings } from '../shell/Rings'
import { ScreenHeader } from '../shell/ScreenHeader'
import { Switch } from '../shell/Switch'
import { SyncBadge } from '../SyncBadge'

interface Props {
  sync: SyncState
  onGo: (tab: Tab) => void
  onExport: () => void
  onImport: () => void
  onHistory: () => void
  onChangeCode: () => void
  onSettings: () => void
  onReset: () => void
  onLogout: () => void
}

const TITLE_WEIGHT = 'var(--title-weight)' as unknown as number

/**
 * «Ещё»: оформление и размер текста, разделы второго плана и служебное.
 * Превью темы — не картинка, а настоящие карточка, кнопка, кольца и полоса
 * прогресса, отрисованные переменными этой темы.
 */
export function ToolsTab({ sync, onGo, onExport, onImport, onHistory, onChangeCode, onSettings, onReset, onLogout }: Props) {
  const { state } = useData()
  const isMobile = useIsMobile()
  const toast = useToast()
  const display = useDisplay()
  const doc = state.doc

  useEffect(() => {
    loadAllThemeFonts()
  }, [])

  const pick = (look: Look) => {
    if (look.id === display.themeId) return
    setDisplay({ themeId: look.id })
    toast(`Оформление «${look.name}»`)
  }

  const summary: Record<string, string> = {
    wheel: doc.sectors.length ? `${doc.sectors.length} ${plural(doc.sectors.length, 'цель', 'цели', 'целей')}` : 'пусто',
    track: `${doc.acts.length} ${plural(doc.acts.length, 'кнопка', 'кнопки', 'кнопок')}`,
    habits: `${doc.habits.length} привычек · ${doc.reminders.length} ${plural(doc.reminders.length, 'напоминание', 'напоминания', 'напоминаний')}`,
    fin: `${doc.fin.mandatory.length} обязательных · ${doc.fin.oneTime.length} запланировано`,
    an: 'по трекеру и колесу',
    arch: doc.archive.length ? `${doc.archive.length} в архиве` : 'пусто',
  }

  const service: { label: string; hint: string; onClick: () => void; danger?: boolean; hidden?: boolean }[] = [
    { label: 'Экспорт в JSON', hint: 'скачать копию всех данных', onClick: onExport },
    { label: 'Импорт из JSON', hint: 'заменить данные файлом', onClick: onImport },
    { label: 'История версий', hint: 'откатиться к прошлому сохранению', onClick: onHistory, hidden: sync === 'off' || sync === 'denied' },
    { label: 'Начать заново', hint: 'сбросить колесо, привычки, финансы', onClick: onReset },
    { label: 'Настройки', hint: 'валюта, «Смотреть», курсы', onClick: onSettings },
    { label: 'Сменить код', hint: 'перенести данные под новый код', onClick: onChangeCode },
    { label: 'Установить приложение', hint: 'на экран телефона', onClick: askInstallHelp },
    { label: 'Устройства разработки', hint: 'на чём писалась «Система»', onClick: askDevices },
    { label: 'Выйти', hint: 'данные останутся под кодом', onClick: onLogout, danger: true },
  ]

  return (
    <main style={{ maxWidth: 'calc(1000px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      <ScreenHeader title="Ещё" sub="оформление, разделы второго плана и данные" right={<SyncBadge state={sync} compact />} />

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '4px 4px 4px' }}>
        Оформление · {THEMES.length}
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

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '28px 4px 12px' }}>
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
      </section>

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '28px 4px 12px' }}>
        Разделы
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))', gap: isMobile ? 10 : 14 }}>
        {TOOLS.map((t, i) => (
          <button key={t.key} className="rise h-press h-lift" onClick={() => onGo(t.key)} style={{ ...toolCard, '--i': i } as CSSProperties}>
            <span style={toolIco}>
              <Icon name={t.icon} size={24} />
            </span>
            <span style={{ fontWeight: 700, fontSize: fs(16), color: C.textBright, marginTop: 12 }}>{t.label}</span>
            <span style={{ fontSize: fs(13.5), color: C.muted, marginTop: 4, lineHeight: 1.4 }}>{t.blurb}</span>
            <span style={{ fontFamily: MONO, fontSize: fs(12.5), color: C.dim, marginTop: 8 }}>{summary[t.key]}</span>
          </button>
        ))}
      </div>

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '28px 4px 12px' }}>
        Данные и приложение
      </div>
      <div className="rise" style={card({ padding: 6 })}>
        {service
          .filter((s) => !s.hidden)
          .map((s, i, arr) => (
            <button key={s.label} className="h-row" onClick={s.onClick} style={{ ...serviceRow, borderBottom: i < arr.length - 1 ? `1px solid ${C.line}` : 'none' }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: fs(16), fontWeight: 600, color: s.danger ? C.danger : C.text }}>{s.label}</span>
                <span style={{ display: 'block', fontSize: fs(13.5), color: C.muted, marginTop: 2 }}>{s.hint}</span>
              </span>
              <span style={{ color: C.dim, display: 'grid' }}>
                <Icon name="chevron" size={18} />
              </span>
            </button>
          ))}
      </div>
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

const toolCard: CSSProperties = {
  ...card({ padding: 16 }),
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  textAlign: 'left',
  cursor: 'pointer',
  color: C.text,
  fontFamily: 'inherit',
}

const toolIco: CSSProperties = {
  width: 46,
  height: 46,
  borderRadius: 'min(14px, var(--r-btn))',
  display: 'grid',
  placeItems: 'center',
  background: tint(C.accent, 0.14),
  color: C.accentBright,
}

const serviceRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  width: '100%',
  padding: '13px 12px',
  background: 'none',
  border: 'none',
  textAlign: 'left',
  cursor: 'pointer',
  fontFamily: 'inherit',
  borderRadius: 'var(--r-row)',
}
