import { useEffect, useRef, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { useScrollLock } from '../../hooks/useScrollLock'
import { deliverImageFile, fetchImageFile, openImageDownload } from '../../state/media'
import { useToast } from '../../state/ToastProvider'
import { fs, C, iconBtn } from '../../theme'
import { Icon } from '../shell/Icon'

interface Props {
  images: string[]
  startIndex: number
  onClose: () => void
}

/** Свайп короче этого считается тапом, а не листанием */
const SWIPE_THRESHOLD_PX = 40

/** idle — ничего; loading — файл грузится; ready — файл готов, ждём второго нажатия */
type Saving = 'idle' | 'loading' | 'ready'

/** Полноэкранный просмотр фото идеи — вместо открытия ссылки в новой вкладке */
export function Lightbox({ images, startIndex, onClose }: Props) {
  const toast = useToast()
  const [index, setIndex] = useState(startIndex)
  // состояние кнопки привязано к адресу: у другого фото свой файл, и «готово,
  // нажми ещё раз» к нему не относится
  const [savingFor, setSavingFor] = useState<{ url: string; state: Saving } | null>(null)
  const touchX = useRef<number | null>(null)
  // загруженные файлы: повторное «Скачать» того же фото не тянет его заново
  const files = useRef(new Map<string, File>())

  useScrollLock()

  const prev = () => setIndex((i) => Math.max(i - 1, 0))
  const next = () => setIndex((i) => Math.min(i + 1, images.length - 1))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const url = images[index]!
  const saving: Saving = savingFor?.url === url ? savingFor.state : 'idle'
  const setSaving = (state: Saving) => setSavingFor({ url, state })

  const save = async (e: SyntheticEvent) => {
    e.stopPropagation()
    if (saving === 'loading') return
    let file = files.current.get(url)
    if (!file) {
      setSaving('loading')
      const loaded = await fetchImageFile(url)
      if (!loaded) {
        // файл не отдался скрипту — пусть браузер скачает его сам по прямому адресу
        setSaving('idle')
        openImageDownload(url)
        return
      }
      file = loaded
      files.current.set(url, file)
    }
    const result = await deliverImageFile(file)
    if (result === 'needs-tap') {
      setSaving('ready')
      toast('Фото готово — нажми «Сохранить» ещё раз')
      return
    }
    setSaving('idle')
    if (result === 'downloaded') toast('Фото скачано')
  }

  const hasMultiple = images.length > 1
  // события просмотра не должны всплывать по дереву React в карточку идеи: её
  // долгое нажатие открывало бы контекстное меню под просмотром, а правая
  // кнопка — меню идеи вместо «Сохранить изображение»
  const stop = (e: SyntheticEvent) => e.stopPropagation()

  // Портал в body: без него оверлей стекуется внутри z-index-контекста Shell
  // и уходит под нижнюю панель (та выше по z-index, но снаружи этого контекста).
  return createPortal(
    <div
      data-overlay
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
      onContextMenu={stop}
      onTouchMove={stop}
      onTouchCancel={stop}
      onTouchStart={(e) => {
        e.stopPropagation()
        touchX.current = e.touches[0]!.clientX
      }}
      onTouchEnd={(e) => {
        e.stopPropagation()
        if (touchX.current == null) return
        const dx = e.changedTouches[0]!.clientX - touchX.current
        touchX.current = null
        if (dx > SWIPE_THRESHOLD_PX) prev()
        else if (dx < -SWIPE_THRESHOLD_PX) next()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(6,6,9,.92)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        animation: 'fadeSwap .15s ease',
      }}
    >
      <div style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', right: 14, display: 'flex', gap: 8, zIndex: 1 }}>
        <button
          onClick={(e) => void save(e)}
          aria-label="Скачать фото"
          title="Скачать фото"
          style={{
            ...iconBtn(36),
            width: 'auto',
            padding: '0 12px',
            gap: 7,
            display: 'inline-flex',
            alignItems: 'center',
            fontFamily: 'inherit',
            fontSize: fs(13.5),
            fontWeight: 600,
            ...(saving === 'ready' ? { background: 'var(--btn-bg)', color: 'var(--btn-ink)', border: 'var(--btn-border)' } : null),
          }}
        >
          <Icon name={saving === 'loading' ? 'spinner' : 'download'} size={17} style={saving === 'loading' ? { animation: 'spin .9s linear infinite' } : undefined} />
          {saving === 'loading' ? 'Готовлю…' : saving === 'ready' ? 'Сохранить' : 'Скачать'}
        </button>
        <button onClick={onClose} aria-label="Закрыть" style={iconBtn(36)}>
          <Icon name="x" size={20} />
        </button>
      </div>

      {hasMultiple && index > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            prev()
          }}
          aria-label="Предыдущее фото"
          style={{ ...iconBtn(40), position: 'absolute', left: 10 }}
        >
          <Icon name="back" size={20} />
        </button>
      )}

      <img
        src={url}
        alt=""
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 10 }}
      />

      {hasMultiple && index < images.length - 1 && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            next()
          }}
          aria-label="Следующее фото"
          style={{ ...iconBtn(40), position: 'absolute', right: 10 }}
        >
          <Icon name="chevron" size={20} />
        </button>
      )}

      {hasMultiple && (
        <div
          style={{
            position: 'absolute',
            // сверху слева: внизу по центру появляются тосты и перекрывали бы счётчик
            top: 'calc(22px + env(safe-area-inset-top))',
            left: 18,
            fontSize: fs(12.5),
            color: C.muted,
            fontFamily: 'inherit',
          }}
        >
          {index + 1} / {images.length}
        </div>
      )}
    </div>,
    document.body,
  )
}
