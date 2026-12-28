import { useState } from 'react'
import { showKindLabel } from '../../constants'
import { fmtD } from '../../logic/time'
import { useNow } from '../../state/NowProvider'
import { fs,
  btnCancelSm,
  btnDeleteLink,
  btnDeleteConfirm,
  C,
  fieldLabel,
  input,
  MONO,
  plainCard,
  premiumCard,
} from '../../theme'
import type { Show } from '../../types'
import { Icon } from '../shell/Icon'
import { usePhoto } from '../../hooks/usePhoto'
import { Poster } from '../watch/Poster'
import { SaveButton } from '../SaveButton'

interface Props {
  show: Show
  open: boolean
  onToggle: () => void
  onSave: (show: Show) => void
  onCopyLink: () => void
  onFinish: () => void
  /** вернуть досмотренное обратно в очередь */
  onUnfinish: () => void
  onDelete: () => void
  /** «не хочу смотреть» — запись уезжает на нижнюю полку, не удаляясь */
  onDrop: () => void
  /** id стиля обводки, если запись «в первую очередь»; null — обычная карточка */
  premium?: string | null
}

export function ShowCard({ show, open, onToggle, onSave, onCopyLink, onFinish, onUnfinish, onDelete, onDrop, premium }: Props) {
  const photo = usePhoto()
  const now = useNow()
  const [season, setSeason] = useState(String(show.season || ''))
  const [episode, setEpisode] = useState(String(show.episode || ''))
  const [minute, setMinute] = useState(String(show.minute || ''))
  const [ratingText, setRatingText] = useState(show.rating ? String(show.rating) : '')
  const [priorityText, setPriorityText] = useState(show.priority ? String(show.priority) : '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const isFilm = show.kind === 'film'
  const finished = !!show.finishedAt

  const savePosition = () => {
    const s = parseInt(season.replace(/\s/g, ''), 10)
    const e = parseInt(episode.replace(/\s/g, ''), 10)
    const m = parseInt(minute.replace(/\s/g, ''), 10)
    const r = parseFloat(ratingText.replace(',', '.'))
    const p = parseInt(priorityText, 10)
    onSave({
      ...show,
      season: isFilm ? 0 : Number.isFinite(s) ? Math.max(0, s) : show.season,
      episode: isFilm ? 0 : Number.isFinite(e) ? Math.max(0, e) : show.episode,
      minute: Number.isFinite(m) ? Math.max(0, m) : show.minute,
      rating: Number.isFinite(r) && r > 0 ? Math.min(10, Math.round(r * 10) / 10) : 0,
      priority: Number.isInteger(p) && p >= 1 && p <= 10 ? p : 0,
    })
  }

  const positionText = isFilm
    ? show.minute > 0
      ? `на ${show.minute} мин`
      : 'ещё не начал'
    : show.season > 0 || show.episode > 0
      ? `s${show.season}e${show.episode}` + (show.minute > 0 ? `, ${show.minute} мин` : '')
      : // одна минута без серии — тоже начало: иначе запись висит в «Смотрю»
        // с подписью «ещё не начал»
        show.minute > 0
        ? `на ${show.minute} мин`
        : 'ещё не начал'

  return (
    <div style={{ ...plainCard({ padding: '13px 15px' }), ...(premium ? premiumCard(premium) : null) }}>
      {photo.view}
      <div
        className="show-row"
        onClick={onToggle}
        style={{ display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer' }}
      >
        {/* мини-обложка вместо цветного квадрата: запись узнаётся по виду, а не по строке.
            Нажатие на саму обложку показывает картинку целиком и не раскрывает запись */}
        <span
          className="poster-wrap"
          onClick={show.cover ? (e) => { e.stopPropagation(); photo.open(show.cover!) } : undefined}
          style={{ perspective: '460px', flex: 'none', cursor: show.cover ? 'zoom-in' : undefined }}
        >
          <Poster show={show} width={42} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: fs(16), fontWeight: 600, color: C.textBright, overflowWrap: 'anywhere' }}>
            {show.title}
          </div>
          <div style={{ fontSize: fs(13), color: C.muted, marginTop: 1 }}>
            {showKindLabel(show.kind)} · {finished ? `просмотрено ${fmtD(show.finishedAt!, now)}` : positionText}
            {show.rating > 0 && (
              <span style={{ color: 'var(--accent)', marginLeft: 7 }}><Icon name="star" size={12} fluid filled /> {show.rating}</span>
            )}
            {!finished && show.priority > 0 && (
              <span style={{ fontFamily: MONO, color: C.faint, marginLeft: 7 }}>хочу: {show.priority}</span>
            )}
          </div>
          {show.quote && (
            <div
              style={{
                marginTop: 7,
                paddingLeft: 9,
                borderLeft: `2px solid ${show.color}88`,
                fontSize: fs(13.5),
                color: C.text,
                fontStyle: 'italic',
                overflowWrap: 'anywhere',
              }}
            >
              {show.quote}
            </div>
          )}
        </div>
        <button
          className="show-row-x"
          aria-label={finished || show.dropped ? 'Вернуть в очередь' : 'Не хочу смотреть'}
          title={
            finished
              ? 'Вернуть в очередь — уйдёт с полки «Просмотрено»'
              : show.dropped
                ? 'Вернуть в очередь'
                : 'Не хочу смотреть — уедет на нижнюю полку'
          }
          onClick={(e) => {
            e.stopPropagation()
            if (finished) onUnfinish()
            else onDrop()
          }}
          style={{
            flex: 'none',
            width: 26,
            height: 26,
            border: '1px solid color-mix(in srgb, var(--muted) 30%, transparent)',
            borderRadius: 7,
            background: 'none',
            color: C.faint,
            fontSize: fs(13),
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <Icon name={finished || show.dropped ? 'undo' : 'x'} size={15} />
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 14, borderTop: '1px dashed color-mix(in srgb, var(--muted) 25%, transparent)', paddingTop: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!isFilm && !finished && (
              <>
                <div style={{ flex: '1 1 90px' }}>
                  <div style={fieldLabel}>Сезон</div>
                  <input
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}
                    inputMode="numeric"
                    placeholder="1"
                    style={input}
                  />
                </div>
                <div style={{ flex: '1 1 90px' }}>
                  <div style={fieldLabel}>Серия</div>
                  <input
                    value={episode}
                    onChange={(e) => setEpisode(e.target.value)}
                    inputMode="numeric"
                    placeholder="3"
                    style={input}
                  />
                </div>
              </>
            )}
            {!finished && (
            <div style={{ flex: '1 1 90px' }}>
              <div style={fieldLabel}>Минута</div>
              <input
                value={minute}
                onChange={(e) => setMinute(e.target.value)}
                inputMode="numeric"
                placeholder="12"
                style={{ ...input, fontFamily: MONO }}
              />
            </div>
            )}
            <div style={{ flex: '1 1 90px' }}>
              <div style={fieldLabel}>Рейтинг</div>
              <input
                value={ratingText}
                onChange={(e) => setRatingText(e.target.value)}
                inputMode="decimal"
                placeholder="8.4"
                aria-label="Внешний рейтинг, 0–10"
                style={{ ...input, fontFamily: MONO }}
              />
            </div>
            {!finished && (
            <div style={{ flex: '1 1 90px' }}>
              <div style={fieldLabel}>Хочу (1–10)</div>
              <input
                value={priorityText}
                onChange={(e) => setPriorityText(e.target.value)}
                inputMode="numeric"
                placeholder="7"
                aria-label="Приоритет просмотра, 1–10; 10 — в первую очередь"
                style={{ ...input, fontFamily: MONO }}
              />
            </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 9, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <SaveButton label={finished ? 'Сохранить' : 'Сохранить позицию'} onSave={savePosition} />
            <button className="h-ghost-bright" style={btnCancelSm} onClick={finished ? onUnfinish : onFinish}>
              {finished ? 'Вернуть в список' : 'Досмотрел'}
            </button>
            {show.link && (
              <>
                {/* копия ссылки нужнее перехода: внешний браузер открывает её без входа в аккаунт */}
                <button className="h-ghost-bright" style={btnCancelSm} onClick={onCopyLink}>
                  <Icon name="copy" size={13} fluid /> Ссылка
                </button>
                <a
                  href={show.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-ghost-bright"
                  style={{ ...btnCancelSm, textDecoration: 'none', display: 'inline-block' }}
                >
                  Смотреть <Icon name="external" size={13} fluid />
                </a>
              </>
            )}
            <div style={{ flex: 1 }} />
            {confirmDelete ? (
              <>
                <button style={btnDeleteConfirm} onClick={onDelete}>
                  Точно убрать
                </button>
                <button style={btnCancelSm} onClick={() => setConfirmDelete(false)}>
                  Отмена
                </button>
              </>
            ) : (
              <button style={btnDeleteLink} onClick={() => setConfirmDelete(true)}>
                Убрать
              </button>
            )}
          </div>

          <div style={{ fontSize: fs(12), color: C.faint, marginTop: 10 }}>
            добавлено {fmtD(show.startedAt, now)}
            {finished && ` · просмотрено ${fmtD(show.finishedAt!, now)}`}
          </div>
        </div>
      )}
    </div>
  )
}
