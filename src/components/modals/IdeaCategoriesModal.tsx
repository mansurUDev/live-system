import { useState } from 'react'
import { IDEA_CATEGORY_FALLBACK, MAX_IDEA_CATEGORY } from '../../constants'
import { planCategoryRemap, type CategoryDraft, type IdeaCategory } from '../../logic/ideaCategories'
import { plural } from '../../logic/time'
import { btnAccent, btnGhost, C, fs, iconBtn, input, noticeBox } from '../../theme'
import { Icon } from '../shell/Icon'
import { Modal } from './Modal'

interface Props {
  categories: IdeaCategory[]
  /** категория, с которой открыли окно, — её поле в фокусе */
  focus?: string
  /** открыть сразу с пометкой «удалить» у этой категории */
  removing?: string
  onCancel: () => void
  /** прежнее название → новое; только изменившиеся */
  onSave: (map: Record<string, string>) => void
}

/**
 * Категории идей: переименовать, слить, удалить.
 *
 * Отдельного списка категорий нет — категория живёт в самой идее, поэтому
 * здесь правятся сразу все идеи категории. Последствия (куда уедут идеи, что
 * сольётся) показаны до сохранения.
 */
export function IdeaCategoriesModal({ categories, focus, removing, onCancel, onSave }: Props) {
  const [drafts, setDrafts] = useState<CategoryDraft[]>(() =>
    categories.map((c) => ({ name: c.name, next: c.name, remove: c.name === removing && c.name !== IDEA_CATEGORY_FALLBACK })),
  )
  const counts = new Map(categories.map((c) => [c.name, c.count]))
  const plan = planCategoryRemap(drafts)
  const changed = Object.keys(plan.map).length > 0

  const patch = (name: string, p: Partial<CategoryDraft>) =>
    setDrafts((list) => list.map((d) => (d.name === name ? { ...d, ...p } : d)))

  const ideasWord = (n: number) => `${n} ${plural(n, 'идея', 'идеи', 'идей')}`

  const notes: string[] = [
    ...drafts.filter((d) => d.remove).map((d) => `«${d.name}» исчезнет, ${ideasWord(counts.get(d.name) ?? 0)} — в «${IDEA_CATEGORY_FALLBACK}»`),
    ...plan.merges
      // удаление уже объяснено строкой выше — здесь только слияния по названию
      .map((m) => ({ ...m, from: m.from.filter((n) => !drafts.find((d) => d.name === n)?.remove) }))
      .filter((m) => m.from.length > 1)
      .map((m) => `${m.from.map((n) => `«${n}»`).join(' и ')} станут одной категорией «${m.into}»`),
  ]

  const submit = () => {
    if (changed) onSave(plan.map)
    else onCancel()
  }

  return (
    <Modal
      title="Категории идей"
      width={440}
      onClose={onCancel}
      footer={
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={btnGhost} onClick={onCancel}>
            Отмена
          </button>
          <button className="h-accent" style={{ ...btnAccent, opacity: changed ? 1 : 0.5 }} onClick={submit}>
            Сохранить
          </button>
        </div>
      }
    >
      <div style={{ fontSize: fs(13.5), color: C.muted, marginTop: 6, lineHeight: 1.45 }}>
        Новое название получат все идеи категории. Одинаковые названия сливаются.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
        {drafts.map((d) => (
          <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <input
              value={d.remove ? d.name : d.next}
              onChange={(e) => patch(d.name, { next: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
              }}
              disabled={d.remove}
              autoFocus={d.name === focus}
              maxLength={MAX_IDEA_CATEGORY}
              aria-label={`Название категории «${d.name}»`}
              style={{
                ...input,
                marginTop: 0,
                flex: 1,
                minWidth: 0,
                ...(d.remove ? { textDecoration: 'line-through', opacity: 0.55 } : null),
              }}
            />
            <span style={{ flex: 'none', fontSize: fs(12.5), color: C.dim, minWidth: 'calc(58px * var(--fs, 1))', textAlign: 'right' }}>
              {ideasWord(counts.get(d.name) ?? 0)}
            </span>
            {/* запасную категорию удалить некуда: её идеи «переехали» бы в неё же */}
            {d.name === IDEA_CATEGORY_FALLBACK ? (
              <span style={{ width: 34, flex: 'none' }} />
            ) : (
              <button
                onClick={() => patch(d.name, { remove: !d.remove })}
                aria-label={d.remove ? `Не удалять «${d.name}»` : `Удалить категорию «${d.name}»`}
                title={d.remove ? 'Не удалять' : 'Удалить категорию'}
                style={{ ...iconBtn(34), color: d.remove ? C.text : C.dangerText }}
              >
                <Icon name={d.remove ? 'undo' : 'trash'} size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      {notes.length > 0 && (
        <div role="status" style={{ ...noticeBox, display: 'block', marginTop: 14 }}>
          {notes.map((n) => (
            <div key={n} style={{ overflowWrap: 'anywhere' }}>
              {n}
            </div>
          ))}
        </div>
      )}
      {drafts.some((d) => !d.remove && !d.next.trim()) && (
        <div style={{ fontSize: fs(12.5), color: C.dim, marginTop: 8 }}>Пустое поле оставит прежнее название.</div>
      )}
    </Modal>
  )
}
