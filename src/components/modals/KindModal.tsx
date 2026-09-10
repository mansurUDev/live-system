import { useState } from 'react'
import { Modal } from './Modal'
import { InlineNotice } from './InlineNotice'
import { MAX_SHOW_KIND, SHOW_KIND_LABELS, SHOW_KINDS } from '../../constants'
import { findDuplicate } from '../../logic/text'
import { btnAccent, btnGhost, errText, fieldLabel, input } from '../../theme'

interface Props {
  /** имя переименовываемой категории; без него — заводим новую */
  initial?: string
  /** уже существующие категории — чтобы не завести вторую с тем же именем */
  existing: string[]
  onCancel: () => void
  onSave: (name: string) => void
}

/** Подписи встроенных видов заняты: своя «Дорама» путалась бы с настоящей */
const RESERVED = SHOW_KINDS.map((k) => SHOW_KIND_LABELS[k].toLowerCase())

export function KindModal({ initial, existing, onCancel, onSave }: Props) {
  const [name, setName] = useState(initial ?? '')
  const [error, setError] = useState('')
  const [dup, setDup] = useState<string | null>(null)

  const submit = () => {
    const t = name.trim().slice(0, MAX_SHOW_KIND)
    if (!t) return setError('Напиши название категории')
    if (RESERVED.includes(t.toLowerCase())) return setError('Так называется встроенная категория — выбери другое имя')
    const sameName = findDuplicate(t, existing.filter((k) => k !== initial))
    if (sameName) {
      setError('')
      return setDup(`Категория «${sameName}» уже есть`)
    }
    onSave(t)
  }

  return (
    <Modal
      title={initial ? 'Переименовать категорию' : 'Новая категория'}
      width={380}
      onClose={onCancel}
      footer={
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={btnGhost} onClick={onCancel}>
            Отмена
          </button>
          <button className="h-accent" style={btnAccent} onClick={submit}>
            {initial ? 'Сохранить' : 'Добавить'}
          </button>
        </div>
      }
    >
      <div style={{ marginTop: 12 }}>
        <div style={fieldLabel}>Название</div>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          autoFocus
          maxLength={MAX_SHOW_KIND}
          placeholder="Стендапы"
          style={input}
        />
      </div>
      {dup && <InlineNotice text={dup} onClose={() => setDup(null)} />}
      {error && <div style={errText}>{error}</div>}
    </Modal>
  )
}
