import { fs, btnAccent, btnCancelSm, btnDeleteConfirm, btnDeleteLink, C, chipSquare, plainCard } from '../../theme'
import type { Video } from '../../types'
import { Icon } from '../shell/Icon'
import { usePhoto } from '../../hooks/usePhoto'

interface Props {
  video: Video
  confirmingDelete: boolean
  onFinish: () => void
  onEdit: () => void
  onCopyLink: () => void
  onAskDelete: () => void
  onCancelDelete: () => void
  onDelete: () => void
}

export function VideoCard({
  video,
  confirmingDelete,
  onFinish,
  onEdit,
  onCopyLink,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: Props) {
  const photo = usePhoto()
  return (
    <div style={plainCard({ padding: '13px 15px' })}>
      {photo.view}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt=""
            onClick={() => photo.open(video.thumbnail!)}
            style={{ width: 88, height: 50, objectFit: 'cover', borderRadius: 8, flex: 'none', cursor: 'zoom-in' }}
          />
        ) : (
          <span style={{ ...chipSquare(video.color), width: 50, height: 50, borderRadius: 8 }} />
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: fs(15.5), fontWeight: 600, color: C.textBright, overflowWrap: 'anywhere' }}
          >
            {video.title}
          </a>
          {video.channel && <div style={{ fontSize: fs(13), color: C.muted, marginTop: 1 }}>{video.channel}</div>}
          {video.note && (
            <div style={{ fontSize: fs(13), fontStyle: 'italic', color: C.textSoft, marginTop: 4, overflowWrap: 'anywhere' }}>
              {video.note}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 9, marginTop: 11, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* копия ссылки нужнее перехода: внешний браузер открывает её без входа в аккаунт */}
        <button className="h-ghost-bright" style={btnCancelSm} onClick={onCopyLink}>
          <Icon name="copy" size={13} fluid /> Ссылка
        </button>
        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="h-ghost-bright"
          style={{ ...btnCancelSm, textDecoration: 'none', display: 'inline-block' }}
        >
          Смотреть <Icon name="external" size={13} fluid />
        </a>
        <button className="h-accent" style={{ ...btnAccent, fontSize: fs(13.5), padding: '8px 14px' }} onClick={onFinish}>
          Просмотрено
        </button>
        <button
          className="h-edit"
          onClick={onEdit}
          aria-label="Изменить видео"
          style={{
            fontFamily: 'inherit',
            fontSize: fs(13),
            color: C.muted,
            background: 'none',
            border: '1px solid color-mix(in srgb, var(--muted) 30%, transparent)',
            borderRadius: 9,
            padding: '7px 10px',
            cursor: 'pointer',
          }}
        >
          <Icon name="pencil" size={14} fluid />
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
    </div>
  )
}
