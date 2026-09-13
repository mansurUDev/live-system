import { useState } from 'react'
import { fs, btnCancelSm, btnDeleteConfirm, btnDeleteLink, btnEdit, C, chipDot, plainCard } from '../../theme'
import { Lightbox } from './Lightbox'
import type { Idea } from '../../types'
import { Icon } from '../shell/Icon'

interface Props {
  idea: Idea
  confirmingDelete: boolean
  onToggleDone: () => void
  onTogglePin: () => void
  onToggleCheck: (checkId: string) => void
  onEdit: () => void
  onToBook: () => void
  onToExpense: () => void
  onAskDelete: () => void
  onCancelDelete: () => void
  onDelete: () => void
}

/** После этой длины текст сворачивается в ~4 строки — точный подсчёт строк не нужен, это не типографика */
const COLLAPSE_AT = 220

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function IdeaCard({
  idea,
  confirmingDelete,
  onToggleDone,
  onTogglePin,
  onToggleCheck,
  onEdit,
  onToBook,
  onToExpense,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const long = idea.text.length > COLLAPSE_AT
  const checksDone = idea.checklist.filter((c) => c.done).length

  return (
    <div
      style={{
        ...plainCard({ padding: '13px 15px', opacity: idea.done ? 0.7 : 1 }),
        // приоритетную видно с одного взгляда, не вчитываясь в список
        ...(idea.pinned
          ? {
              border: '1px solid color-mix(in srgb, var(--accent) 50%, transparent)',
              background: 'linear-gradient(165deg, color-mix(in srgb, var(--accent) 9%, transparent), color-mix(in srgb, var(--bg) 50%, transparent))',
              boxShadow: '0 0 18px color-mix(in srgb, var(--accent) 10%, transparent)',
            }
          : null),
      }}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        {/* ручка: тянуть можно только за неё — остальная карточка кликабельна */}
        <span
          data-drag-handle
          aria-hidden
          title="Перетащить"
          style={{
            marginTop: 1,
            width: 18,
            flex: 'none',
            alignSelf: 'stretch',
            color: C.faint,
            fontSize: fs(13),
            lineHeight: '20px',
            textAlign: 'center',
            cursor: 'grab',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          <Icon name="grip" size={18} style={{ display: 'block' }} />
        </span>

        <button
          onClick={onToggleDone}
          aria-label={idea.done ? 'Не воплощена' : 'Воплощена'}
          style={{
            marginTop: 2,
            width: 20,
            height: 20,
            borderRadius: 6,
            border: `1.5px solid ${idea.done ? C.ok : 'color-mix(in srgb, var(--muted) 40%, transparent)'}`,
            background: idea.done ? C.ok : 'transparent',
            color: 'var(--accent-ink)',
            fontSize: fs(13),
            lineHeight: '17px',
            cursor: 'pointer',
            flex: 'none',
          }}
        >
          {idea.done ? <Icon name="check" size={15} stroke={2.6} /> : null}
        </button>

        <button
          onClick={onTogglePin}
          aria-label={idea.pinned ? 'Убрать из приоритетных' : 'В приоритет — наверх списка'}
          title={idea.pinned ? 'Убрать из приоритетных' : 'В приоритет — наверх списка'}
          style={{
            marginTop: 1,
            width: 20,
            height: 20,
            flex: 'none',
            border: 'none',
            background: 'none',
            padding: 0,
            fontSize: fs(14),
            lineHeight: '20px',
            cursor: 'pointer',
            color: idea.pinned ? 'var(--accent)' : C.faint,
            textShadow: idea.pinned ? '0 0 10px color-mix(in srgb, var(--accent) 65%, transparent)' : 'none',
          }}
        >
          <Icon name="star" size={18} fluid filled={!!idea.pinned} />
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: fs(15.5),
                fontWeight: 600,
                color: C.textBright,
                overflowWrap: 'anywhere',
                textDecoration: idea.done ? 'line-through' : 'none',
              }}
            >
              {idea.title}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: fs(12), color: C.muted }}>
              <span style={chipDot('var(--accent)')} />
              {idea.category}
            </span>
            {idea.checklist.length > 0 && (
              <span
                style={{
                  fontSize: fs(12),
                  fontWeight: 600,
                  color: checksDone === idea.checklist.length ? C.ok : C.muted,
                }}
              >
                {checksDone}/{idea.checklist.length}
              </span>
            )}
          </div>

          {idea.text && (
            <>
              <div
                style={{
                  fontSize: fs(14),
                  color: C.textSoft,
                  marginTop: 7,
                  overflowWrap: 'anywhere',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.5,
                  ...(expanded
                    ? null
                    : {
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical' as const,
                        overflow: 'hidden',
                      }),
                }}
              >
                {idea.text}
              </div>
              {long && (
                <button
                  onClick={() => setExpanded((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    marginTop: 4,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: fs(12.5),
                    color: C.cyanBright,
                  }}
                >
                  {expanded ? 'свернуть' : 'развернуть'}
                </button>
              )}
            </>
          )}

          {idea.checklist.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 10 }}>
              {idea.checklist.map((c) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <button
                    onClick={() => onToggleCheck(c.id)}
                    aria-label={c.done ? 'Снять отметку' : 'Отметить пункт'}
                    style={{
                      marginTop: 1,
                      width: 16,
                      height: 16,
                      flex: 'none',
                      borderRadius: 5,
                      border: `1.5px solid ${c.done ? C.ok : 'color-mix(in srgb, var(--muted) 40%, transparent)'}`,
                      background: c.done ? C.ok : 'transparent',
                      color: 'var(--accent-ink)',
                      fontSize: fs(10),
                      lineHeight: '13px',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {c.done ? <Icon name="check" size={12} stroke={3} /> : null}
                  </button>
                  <span
                    style={{
                      fontSize: fs(13.5),
                      color: c.done ? C.faint : C.textSoft,
                      textDecoration: c.done ? 'line-through' : 'none',
                      overflowWrap: 'anywhere',
                      lineHeight: 1.4,
                    }}
                  >
                    {c.text}
                  </span>
                </div>
              ))}
            </div>
          )}

          {idea.images.length > 0 && (
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 10 }}>
              {idea.images.map((url, i) => (
                <button
                  key={url}
                  onClick={() => setLightboxIndex(i)}
                  aria-label="Открыть фото"
                  style={{
                    padding: 0,
                    border: 'none',
                    background: 'none',
                    cursor: 'zoom-in',
                    borderRadius: 8,
                    overflow: 'hidden',
                    flex: 'none',
                    lineHeight: 0,
                  }}
                >
                  <img
                    src={url}
                    alt=""
                    style={{ width: 60, height: 60, objectFit: 'cover', display: 'block' }}
                  />
                </button>
              ))}
            </div>
          )}

          {idea.links.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 9 }}>
              {idea.links.map((l) => (
                <a
                  key={l.id}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: fs(13), color: C.cyanBright, overflowWrap: 'anywhere' }}
                >
                  {l.label} <span style={{ color: C.faint }}>· {hostname(l.url)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 9, marginTop: 11, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="h-edit" onClick={onEdit} aria-label="Изменить идею" style={btnEdit}>
          <Icon name="pencil" size={15} fluid />
        </button>
        {/* книга — не идея: у неё есть позиция и срок, им место во вкладке «Книги» */}
        <button className="h-ghost-bright" style={btnCancelSm} onClick={onToBook}>
          В книги
        </button>
        {/* покупка — не идея: у неё есть цена и срок, им место в «Финансах» */}
        <button className="h-ghost-bright" style={btnCancelSm} onClick={onToExpense}>
          В расходы
        </button>
        <div style={{ flex: 1 }} />
        {confirmingDelete ? (
          <>
            <button style={btnDeleteConfirm} onClick={onDelete}>
              Точно убрать
            </button>
            <button style={btnCancelSm} onClick={onCancelDelete}>
              Отмена
            </button>
          </>
        ) : (
          <button style={btnDeleteLink} onClick={onAskDelete}>
            Убрать
          </button>
        )}
      </div>

      {lightboxIndex !== null && (
        <Lightbox images={idea.images} startIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
    </div>
  )
}
