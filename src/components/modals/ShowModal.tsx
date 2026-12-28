import { useState } from 'react'
import { Modal } from './Modal'
import { MAX_SHOW_KIND, PAL, SHOW_KIND_LABELS, SHOW_KINDS } from '../../constants'
import { cleanShareUrl } from '../../logic/links'
import { findDuplicate } from '../../logic/text'
import { A } from '../../state/actions'
import { btnAccent, btnGhost, C, chipBtn, errText, fieldLabel, input, swatch } from '../../theme'
import { InlineNotice } from './InlineNotice'
import type { Show } from '../../types'
import { usePhoto } from '../../hooks/usePhoto'

interface Props {
  usedColors: string[]
  /** весь список — чтобы не завести вторую такую же запись; досмотренные тоже считаются */
  shows: Show[]
  /** запись для правки; без неё модалка создаёт новую */
  initial?: Show
  /** заготовка из «Поделиться»: название и ссылка */
  prefill?: { title?: string; link?: string; kind?: string }
  /** свои категории — чтобы не печатать заново уже заведённую */
  customKinds?: string[]
  onCancel: () => void
  onSave: (show: Show) => void
}

export function ShowModal({ usedColors, shows, initial, prefill, customKinds = [], onCancel, onSave }: Props) {
  // категория берётся из правки, затем из догадки «Поделиться», иначе фильм
  const seedKind = initial?.kind ?? prefill?.kind ?? 'film'
  const builtinInitial = (SHOW_KINDS as readonly string[]).includes(seedKind)
  const [title, setTitle] = useState(initial?.title ?? prefill?.title ?? '')
  const [kind, setKind] = useState<string>(builtinInitial ? seedKind : 'film')
  // null — выбран встроенный вид; строка — включён режим своей категории
  const [custom, setCustom] = useState<string | null>(builtinInitial ? null : seedKind)
  const [color, setColor] = useState(
    initial?.color ?? (PAL.find((c) => !usedColors.includes(c)) ?? PAL[8]!),
  )
  const [link, setLink] = useState(initial?.link ?? prefill?.link ?? '')
  const [cover, setCover] = useState(initial?.cover ?? '')
  const [error, setError] = useState('')
  const [dup, setDup] = useState<string | null>(null)
  const photo = usePhoto()

  // при правке сама запись дублем себе не считается
  const others = shows.filter((s) => s.id !== initial?.id)

  const submit = () => {
    const t = title.trim()
    if (!t) return setError('Напиши название')
    if (custom !== null && !custom.trim()) return setError('Напиши свою категорию')
    const k = custom !== null ? custom.trim().slice(0, MAX_SHOW_KIND) : kind
    const cleanLink = link.trim() ? cleanShareUrl(link.trim()) : ''

    const sameName = findDuplicate(t, others.map((s) => s.title))
    if (sameName) {
      setError('')
      return setDup(`«${sameName}» уже есть в списке`)
    }
    // ссылка вторая по надёжности примета: название могли записать иначе
    const sameLink = cleanLink ? others.find((s) => s.link && cleanShareUrl(s.link) === cleanLink) : null
    if (sameLink) {
      setError('')
      return setDup(`Эта ссылка уже есть в списке — «${sameLink.title}»`)
    }
    const c = cover.trim()
    onSave(
      initial
        ? { ...initial, title: t, kind: k, color, link: cleanLink, ...(c ? { cover: c } : null) }
        : { ...A.newShow(t, k, color, cleanLink), ...(c ? { cover: c } : null) },
    )
  }

  return (
    <>
      {photo.view}
      <Modal
      title={initial ? 'Изменить' : 'Новое в очереди'}
      width={440}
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
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            setError('')
          }}
          autoFocus
          placeholder="Начало"
          style={input}
        />
      </div>

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>Вид</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          {SHOW_KINDS.map((k) => (
            <button
              key={k}
              style={chipBtn(custom === null && kind === k, 'var(--info)')}
              onClick={() => {
                setKind(k)
                setCustom(null)
              }}
            >
              {SHOW_KIND_LABELS[k]}
            </button>
          ))}
          {customKinds.map((k) => (
            <button
              key={k}
              style={chipBtn(custom === null && kind === k, 'var(--info)')}
              onClick={() => {
                setKind(k)
                setCustom(null)
              }}
            >
              {k}
            </button>
          ))}
          <button style={chipBtn(custom !== null, 'var(--info)')} onClick={() => setCustom((c) => c ?? '')}>
            Своя…
          </button>
        </div>
        {custom !== null && (
          <input
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
              setError('')
            }}
            autoFocus
            maxLength={MAX_SHOW_KIND}
            placeholder="Стендапы"
            aria-label="Своя категория"
            style={input}
          />
        )}
      </div>

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>
          Где смотрю <span style={{ color: C.faint }}>— необязательно</span>
        </div>
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" style={input} />
      </div>

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>
          Обложка <span style={{ color: C.faint }}>— подберётся сама, можно вставить ссылку на картинку</span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <input value={cover} onChange={(e) => setCover(e.target.value)} placeholder="https://…" style={{ ...input, flex: 1, minWidth: 0 }} />
          {cover.trim() && (
            <img
              src={cover.trim()}
              alt=""
              onClick={() => photo.open(cover.trim())}
              title="Посмотреть целиком"
              style={{ width: 44, height: 66, objectFit: 'cover', borderRadius: 8, flex: 'none', border: `1px solid ${C.line}`, cursor: 'zoom-in' }}
            />
          )}
        </div>
      </div>

      <div style={{ marginTop: 13 }}>
        <div style={fieldLabel}>Цвет</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          {PAL.map((c) => (
            <button key={c} style={swatch(color === c, c)} onClick={() => setColor(c)} aria-label={'Цвет ' + c} />
          ))}
        </div>
      </div>

      {dup && <InlineNotice text={dup} onClose={() => setDup(null)} />}
      {error && <div style={errText}>{error}</div>}
      </Modal>
    </>
  )
}
