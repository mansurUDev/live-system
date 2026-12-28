import { useState } from 'react'
import type { CSSProperties } from 'react'
import { askDevices } from '../../devices'
import { useIsMobile } from '../../hooks/useIsMobile'
import { plural } from '../../logic/time'
import { TOOLS } from '../../nav'
import { useData } from '../../state/DataProvider'
import type { SyncState } from '../../state/useCloudSync'
import { TEXT_STEPS, themeById, THEMES, useDisplay } from '../../themes'
import { C, card, fs, LABEL, MONO, sectionLabel, tint } from '../../theme'
import type { Tab } from '../../types'
import { askInstallHelp } from '../InstallPrompt'
import { Icon } from '../shell/Icon'
import { ScreenHeader } from '../shell/ScreenHeader'
import { SyncBadge } from '../SyncBadge'
import { copyAge } from '../../logic/copies'
import { useWeeklyCopy } from '../../hooks/useWeeklyCopy'
import { CopiesModal } from '../modals/CopiesModal'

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

/**
 * «Ещё»: разделы второго плана, вход в «Оформление» и служебное.
 *
 * Разделы стоят первыми — сюда приходят ради них. Темы живут на своей
 * странице: их превью занимали несколько экранов и отодвигали всё остальное.
 */
export function ToolsTab({ sync, onGo, onExport, onImport, onHistory, onChangeCode, onSettings, onReset, onLogout }: Props) {
  const { state } = useData()
  const isMobile = useIsMobile()
  const display = useDisplay()
  const doc = state.doc
  const look = themeById(display.themeId)
  const textStep = TEXT_STEPS.find((s) => s.id === display.text)
  const { last } = useWeeklyCopy()
  const [copiesOpen, setCopiesOpen] = useState(false)

  const summary: Record<string, string> = {
    wheel: doc.sectors.length ? `${doc.sectors.length} ${plural(doc.sectors.length, 'цель', 'цели', 'целей')}` : 'пусто',
    track: `${doc.acts.length} ${plural(doc.acts.length, 'кнопка', 'кнопки', 'кнопок')}`,
    habits: `${doc.habits.length} ${plural(doc.habits.length, 'привычка', 'привычки', 'привычек')} · ${doc.reminders.length} ${plural(doc.reminders.length, 'напоминание', 'напоминания', 'напоминаний')}`,
    fin: `${doc.fin.mandatory.length} обязательных · ${doc.fin.oneTime.length} запланировано`,
    an: 'по трекеру и колесу',
    arch: doc.archive.length ? `${doc.archive.length} в архиве` : 'пусто',
  }

  const service: { label: string; hint: string; onClick: () => void; danger?: boolean; hidden?: boolean }[] = [
    {
      label: 'Свои копии',
      hint: last ? `последняя — ${copyAge(last)}` : 'заведётся сама, раз в неделю',
      onClick: () => setCopiesOpen(true),
    },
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
    <>
      {copiesOpen && <CopiesModal onClose={() => setCopiesOpen(false)} />}
      <main style={{ maxWidth: 'calc(1000px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px 24px' : '0 24px 40px' }}>
      <ScreenHeader title="Ещё" sub="разделы второго плана, оформление и данные" right={<SyncBadge state={sync} compact />} />

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '4px 4px 12px' }}>
        Разделы
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))', gap: isMobile ? 10 : 14 }}>
        {TOOLS.map((t, i) => (
          <button key={t.key} className="rise h-press h-lift" onClick={() => onGo(t.key)} style={{ ...toolCard(isMobile), '--i': i } as CSSProperties}>
            <span style={toolIco(isMobile)}>
              <Icon name={t.icon} size={isMobile ? 21 : 24} />
            </span>
            <span style={{ fontWeight: 700, fontSize: fs(16), color: C.textBright, marginTop: isMobile ? 9 : 12 }}>{t.label}</span>
            {!isMobile && <span style={{ fontSize: fs(13.5), color: C.muted, marginTop: 4, lineHeight: 1.4 }}>{t.blurb}</span>}
            <span style={{ fontFamily: MONO, fontSize: fs(12.5), color: C.dim, marginTop: isMobile ? 4 : 8 }}>{summary[t.key]}</span>
          </button>
        ))}
      </div>

      <div className={`rise ${LABEL}`} style={{ ...sectionLabel, margin: '28px 4px 12px' }}>
        Оформление
      </div>
      <button className="rise h-press h-lift" onClick={() => onGo('looks')} style={looksRow}>
        <span style={toolIco(isMobile)}>
          <Icon name="palette" size={isMobile ? 21 : 24} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 700, fontSize: fs(16), color: C.textBright }}>{look.name}</span>
          <span style={{ display: 'block', fontSize: fs(13.5), color: C.muted, marginTop: 3, lineHeight: 1.4 }}>
            {THEMES.length} {plural(THEMES.length, 'тема', 'темы', 'тем')} · текст {textStep?.label ?? 'A'}
          </span>
        </span>
        <span aria-hidden="true" style={{ display: 'flex', gap: 5, flex: 'none' }}>
          {[1, 2, 3].map((n) => (
            <span key={n} style={{ width: 12, height: 12, borderRadius: '50%', background: `var(--ring${n})` }} />
          ))}
        </span>
        <span style={{ color: C.dim, display: 'grid', flex: 'none' }}>
          <Icon name="chevron" size={18} />
        </span>
      </button>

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
    </>
  )
}

/** На телефоне плитка ниже: шесть разделов должны помещаться на первом экране */
function toolCard(mobile: boolean): CSSProperties {
  return {
    ...card({ padding: mobile ? 13 : 16 }),
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    textAlign: 'left',
    cursor: 'pointer',
    color: C.text,
    fontFamily: 'inherit',
  }
}

function toolIco(mobile: boolean): CSSProperties {
  const size = mobile ? 40 : 46
  return {
    width: size,
    height: size,
    flex: 'none',
    borderRadius: 'min(14px, var(--r-btn))',
    display: 'grid',
    placeItems: 'center',
    background: tint(C.accent, 0.14),
    color: C.accentBright,
  }
}

const looksRow: CSSProperties = {
  ...card({ padding: 14 }),
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: 13,
  textAlign: 'left',
  cursor: 'pointer',
  color: C.text,
  fontFamily: 'inherit',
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
