import { useEffect } from 'react'
import { HOT_MAX } from '../../constants'
import { DOCK, hotDockHeight } from '../../logic/actLayout'
import { fmtHm } from '../../logic/time'
import { fs, C, NAV_H } from '../../theme'
import type { Activity } from '../../types'
import { ActTile } from './ActTile'
import { Icon } from '../shell/Icon'

interface Props {
  hot: Activity[]
  runningId: string | null
  todayMs: Map<string, number>
  editing: boolean
  /** id перетаскиваемой сейчас кнопки — она рендерится плейсхолдером */
  dragId?: string | null
  /** указатель сейчас над доком, а горячий ряд уже полон — красная рамка-отказ */
  hotRejected?: boolean
  onPress: (id: string) => void
  onEdit: (act: Activity) => void
  onLongPress: (act: Activity, x: number, y: number) => void
  onTogglePin: (id: string) => void
}

/**
 * Закреплённый док горячего ряда на телефоне — под большим пальцем, над BottomNav.
 * Высота строго совпадает с hotDockHeight() в logic/actLayout — та же распорка
 * рендерит просвет под доком в ленте суток. В режиме настройки кнопок остаётся
 * на экране даже пустым — это цель для перетаскивания.
 */
export function HotDock({
  hot,
  runningId,
  todayMs,
  editing,
  dragId = null,
  hotRejected = false,
  onPress,
  onEdit,
  onLongPress,
  onTogglePin,
}: Props) {
  const visible = hot.length > 0 || editing

  // Пока док на экране, он публикует --toast-bottom — полный отступ тоста от
  // низа окна (навигация + док + зазор), чтобы тост вставал над доком, а не под ним.
  useEffect(() => {
    if (!visible) return
    const dockH = hotDockHeight(Math.max(editing ? 1 : 0, hot.length))
    document.documentElement.style.setProperty('--toast-bottom', `calc(${NAV_H + dockH + 10}px + var(--nav-inset, 0px))`)
    return () => {
      document.documentElement.style.removeProperty('--toast-bottom')
    }
  }, [visible, hot.length, editing])

  if (!visible) return null

  return (
    <div
      data-drop-zone="hot"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: `calc(${NAV_H}px + env(safe-area-inset-bottom) + var(--nav-inset, 0px))`,
        zIndex: 60,
        paddingTop: DOCK.padTop,
        paddingBottom: DOCK.padBottom,
        paddingLeft: 10,
        paddingRight: 10,
        // фон темы, а не зашитый тёмный: на светлых темах док был чёрной полосой
        background: 'linear-gradient(180deg, transparent, color-mix(in srgb, var(--bg) 90%, transparent) 30%, color-mix(in srgb, var(--bg) 97%, transparent))',
        borderTop: '1px solid color-mix(in srgb, var(--muted) 10%, transparent)',
      }}
    >
      <div
        style={{
          height: DOCK.caption,
          lineHeight: DOCK.caption + 'px',
          marginBottom: DOCK.captionGap,
          fontSize: fs(11),
          letterSpacing: '1.5px',
          color: C.dim,
          textTransform: 'uppercase',
          overflow: 'hidden',
        }}
      >
        <Icon name="star" size={11} fluid filled style={{ marginRight: 6 }} />Горячий ряд — под большим пальцем
      </div>
      {hot.length ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gridAutoRows: DOCK.chip,
            gap: DOCK.gap,
            ...(hotRejected
              ? { outline: '1px dashed color-mix(in srgb, var(--danger) 55%, transparent)', outlineOffset: 5, borderRadius: 11 }
              : null),
          }}
        >
          {hot.map((act) => (
            <ActTile
              key={act.id}
              act={act}
              variant="dock"
              running={act.id === runningId}
              ms={fmtHm(todayMs.get(act.id) ?? 0)}
              editing={editing}
              dragged={act.id === dragId}
              onPress={onPress}
              onEdit={onEdit}
              onLongPress={onLongPress}
              onTogglePin={onTogglePin}
            />
          ))}
        </div>
      ) : (
        <div
          style={{
            height: DOCK.chip,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px dashed ${hotRejected ? 'color-mix(in srgb, var(--danger) 55%, transparent)' : 'color-mix(in srgb, var(--muted) 32%, transparent)'}`,
            borderRadius: 11,
            fontSize: fs(12.5),
            color: C.faint,
          }}
        >
          Перетащи сюда — до {HOT_MAX} кнопок
        </div>
      )}
    </div>
  )
}
