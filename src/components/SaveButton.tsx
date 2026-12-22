import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { IconName } from '../nav'
import { useData } from '../state/DataProvider'
import type { SaveState } from '../state/syncReconcile'
import { btnAccent, C, fs, tint } from '../theme'
import { Icon } from './shell/Icon'

type Settled = Exclude<SaveState, 'pending'>
type Phase = 'idle' | 'waiting' | Settled

const DONE: Record<Settled, { text: string; hint: string; icon: IconName; color: string }> = {
  synced: { text: 'Сохранено', hint: 'Данные в облаке — видны с любого устройства', icon: 'check', color: C.ok },
  local: {
    text: 'Сохранено на устройстве',
    hint: 'Облако сейчас недоступно — данные лежат здесь и уедут туда, когда появится связь',
    icon: 'check',
    color: C.info,
  },
  'cloud-error': {
    text: 'В облако не ушло',
    hint: 'На этом устройстве данные сохранены; отправка повторится при следующей правке',
    icon: 'alert',
    color: C.danger,
  },
  failed: {
    text: 'Не сохранилось',
    hint: 'Браузер не дал записать данные — выгрузи копию через «Ещё» → «Экспорт в JSON»',
    icon: 'alert',
    color: C.danger,
  },
}

/** Сколько висит итог: ошибку нужно успеть прочитать */
const SHOW_MS: Record<Settled, number> = { synced: 2400, local: 3200, 'cloud-error': 6000, failed: 6000 }

/**
 * Кнопка «Сохранить» с честным ответом.
 *
 * Правка применяется мгновенно, но «сохранено» — это когда её приняло облако,
 * а запрос уходит не сразу. Поэтому после нажатия кнопка показывает
 * «Сохраняю…» и ставит галочку только по подтверждению: из облака, а если
 * облака нет — после записи в хранилище браузера. Ошибка тоже называется
 * ошибкой, а не молчит.
 */
export function SaveButton({ label, onSave }: { label: string; onSave: () => void }) {
  const { saveState, flush } = useData()
  const [phase, setPhase] = useState<Phase>('idle')
  const latest = useRef(saveState)
  latest.current = saveState

  const click = () => {
    flush()
    onSave()
    setPhase('waiting')
  }

  // Итог принимается не в том же рендере, что и нажатие, а чуть позже: за это
  // время документ успевает записаться в хранилище, а состояние — устояться.
  useEffect(() => {
    if (phase !== 'waiting' || saveState === 'pending') return
    const t = setTimeout(() => {
      if (latest.current !== 'pending') setPhase(latest.current)
    }, 220)
    return () => clearTimeout(t)
  }, [phase, saveState])

  useEffect(() => {
    if (phase === 'idle' || phase === 'waiting') return
    const t = setTimeout(() => setPhase('idle'), SHOW_MS[phase])
    return () => clearTimeout(t)
  }, [phase])

  const base: CSSProperties = { ...btnAccent, fontSize: fs(13.5), padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: 7 }

  if (phase === 'idle') {
    return (
      <button className="h-accent" style={base} onClick={click}>
        {label}
      </button>
    )
  }

  if (phase === 'waiting') {
    return (
      <button style={{ ...base, opacity: 0.85 }} onClick={click} aria-live="polite">
        <Icon name="spinner" size={15} style={{ animation: 'spin .9s linear infinite' }} />
        Сохраняю…
      </button>
    )
  }

  const done = DONE[phase]
  return (
    <button
      style={{
        ...base,
        background: tint(done.color, 0.16),
        color: done.color,
        border: `1px solid ${tint(done.color, 0.5)}`,
        boxShadow: 'none',
      }}
      onClick={click}
      title={done.hint}
      aria-live="polite"
    >
      <Icon name={done.icon} size={15} stroke={2.4} />
      {done.text}
    </button>
  )
}
