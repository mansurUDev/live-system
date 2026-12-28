import { useState } from 'react'
import { Lightbox } from '../components/shell/Lightbox'

/**
 * Одна картинка по нажатию: вернёт `open(адрес)` и сам просмотр, который
 * нужно отрисовать рядом. Нужен затем, что открывать фото умеют четыре
 * разных места — обложки, превью видео и фото идей, — и везде это один и
 * тот же показ, а не четыре похожих.
 */
export function usePhoto() {
  const [url, setUrl] = useState<string | null>(null)
  return {
    open: (next: string) => setUrl(next),
    view: url ? <Lightbox images={[url]} startIndex={0} onClose={() => setUrl(null)} /> : null,
  }
}
