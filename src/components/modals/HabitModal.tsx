import { useState } from 'react'
import { Modal } from './Modal'
import { InlineNotice } from './InlineNotice'
import { MAX_HABIT_NAME, MAX_HABIT_NOTE, PAL } from '../../constants'
import { hasLink } from '../../logic/richText'
import { findDuplicate } from '../../logic/text'
import { A } from '../../state/actions'
import { fs,
  btnAccent,
  btnCancelSm,
  btnDeleteConfirm,
  btnDeleteLink,
  btnGhost,
  C,
  chipBtn,
  errText,
  fieldLabel,
  input,
  swatch,
} from '../../theme'
import type { Habit, HabitType } from '../../types'

const TYPES: { key: HabitType; label: string; hint: string }[] = [
  { key: 'do', label: 'Делаю каждый день', hint: 'серия растёт, пока не пропустишь' },
  { key: 'quit', label: 'Держусь без', hint: 'счётчик дней без срыва и журнал причин' },
  { key: 'log', label: 'Замер', hint: 'время числом, без «смог/не смог» — для того, что не полностью в твоей власти' },
]

/** Часы, в которые чаще всего случаются срывы, — быстрые пресеты */
const RISK_PRESETS = [15, 21, 22, 23, 0]

interface Props {
  /** null — создаём новую */
  habit: Habit | null
  /** весь список — чтобы не завести вторую такую же привычку */
  habits: Habit[]
  usedColors: string[]
  onCancel: () => void
  onSave: (habit: Habit) => void
  onDelete: (id: string) => void
}

export function HabitModal({ habit, habits, usedColors, onCancel, onSave, onDelete }: Props) {
  const [type, setType] = useState<HabitType>(habit?.type ?? 'do')
  const [name, setName] = useState(habit?.name ?? '')
  const [color, setColor] = useState(habit?.color ?? PAL.find((c) => !usedColors.includes(c)) ?? PAL[1])
  const [riskHour, setRiskHour] = useState<number | null>(habit?.riskHour ?? null)
  const [note, setNote] = useState(habit?.note ?? '')
  const [error, setError] = useState('')
  const [dup, setDup] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return setError('Напиши название')
    const sameName = findDuplicate(trimmed, habits.filter((h) => h.id !== habit?.id).map((h) => h.name))
    if (sameName) {
      setError('')
      return setDup(`«${sameName}» уже есть в привычках`)
    }

    // тип у заведённой привычки не меняем: у «делаю» и «держусь без» разные
    // счётчики, и подмена обнулила бы накопленное
    const base = habit ?? A.newHabit(type, trimmed.slice(0, MAX_HABIT_NAME), color)
    onSave({
      ...base,
      name: trimmed.slice(0, MAX_HABIT_NAME),
      color,
      riskHour,
      note: note.trim().slice(0, MAX_HABIT_NOTE),
    })
  }

  return (
    <Modal
      title={habit ? 'Привычка' : 'Новая привычка'}
      width={440}
      onClose={onCancel}
      footer={
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 16, flexWrap: 'wrap' }}>
          {habit &&
            (confirmDelete ? (
              <>
                <button style={btnDeleteConfirm} onClick={() => onDelete(habit.id)}>
                  Точно удалить
                </button>
                <button style={btnCancelSm} onClick={() => setConfirmDelete(false)}>
                  Отмена
                </button>
              </>
            ) : (
              <button style={btnDeleteLink} onClick={() => setConfirmDelete(true)}>
                Удалить привычку
              </button>
            ))}
          <div style={{ flex: 1 }} />
          <button style={btnGhost} onClick={onCancel}>
            Отмена
          </button>
          <button className="h-accent" style={btnAccent} onClick={submit}>
            Сохранить
          </button>
        </div>
      }
    >
      {!habit && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 12 }}>
          {TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => setType(t.key)}
              style={{
                textAlign: 'left',
                width: '100%',
                fontFamily: 'inherit',
                color: 'var(--text)',
                cursor: 'pointer',
                padding: '9px 13px',
                borderRadius: 11,
                border: `1px solid ${type === t.key ? 'color-mix(in srgb, var(--accent-bright) 55%, transparent)' : 'color-mix(in srgb, var(--muted) 20%, transparent)'}`,
                background: type === t.key ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'color-mix(in srgb, var(--muted) 4%, transparent)',
                ...(type === t.key ? { boxShadow: '0 0 14px color-mix(in srgb, var(--accent) 20%, transparent)' } : null),
              }}
            >
              <span style={{ fontWeight: 600, fontSize: fs(15) }}>{t.label}</span>
              <span style={{ display: 'block', fontSize: fs(12.5), color: C.muted, marginTop: 1 }}>{t.hint}</span>
            </button>
          ))}
        </div>
      )}

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>Название</div>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          type="text"
          maxLength={MAX_HABIT_NAME}
          placeholder={
            type === 'quit' ? 'например, Газировка' : type === 'log' ? 'например, Во сколько лёг' : 'например, Английский 40 минут'
          }
          style={input}
        />
      </div>

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>Цвет</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          {PAL.map((c) => (
            <button key={c} style={swatch(color === c, c)} onClick={() => setColor(c)} aria-label={'Цвет ' + c} />
          ))}
        </div>
      </div>

      {(habit?.type ?? type) !== 'log' && (
        <div style={{ marginTop: 13 }}>
          <div style={fieldLabel}>
            Час риска <span style={{ color: C.faint }}>— необязательно</span>
          </div>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 6 }}>
            <button style={chipBtn(riskHour === null, 'var(--muted)')} onClick={() => setRiskHour(null)}>
              нет
            </button>
            {RISK_PRESETS.map((hh) => (
              <button key={hh} style={chipBtn(riskHour === hh, 'var(--danger)')} onClick={() => setRiskHour(hh)}>
                {hh}:00
              </button>
            ))}
          </div>
          <div style={{ fontSize: fs(12), color: C.faint, marginTop: 5, lineHeight: 1.45 }}>
            время, к которому обычно случается срыв или становится поздно — брифинг предупредит за
            пару часов, пока решение ещё можно принять
          </div>
        </div>
      )}

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>
          Заметка <span style={{ color: C.faint }}>— необязательно</span>
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={MAX_HABIT_NOTE}
          placeholder="[Видео урок](https://youtu.be/…)"
          style={{ ...input, resize: 'vertical' }}
        />
        <div style={{ fontSize: fs(12), color: C.faint, marginTop: 5, lineHeight: 1.45 }}>
          Ссылка пишется как в телеграме: <span style={{ color: C.textSoft }}>[Ссылка](https://…)</span> — в карточке
          видно только слово «Ссылка», а нажатие на него копирует адрес в буфер. Сам адрес нигде не мозолит глаза.
        </div>
        {note.trim() && !hasLink(note) && note.includes('](') && (
          <div style={{ fontSize: fs(12), color: 'var(--accent)', marginTop: 5, lineHeight: 1.45 }}>
            Похоже на ссылку, но адрес не начинается с http:// или https:// — так она останется обычным текстом.
          </div>
        )}
      </div>

      {dup && <InlineNotice text={dup} onClose={() => setDup(null)} />}
      {error && <div style={errText}>{error}</div>}
    </Modal>
  )
}
