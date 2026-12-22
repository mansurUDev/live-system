/**
 * Сохранение своего фото на устройство — чистая часть: имя файла и запасной
 * адрес. Сама загрузка живёт в state/media.ts, ей нужен браузер.
 */

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i

/** Имя файла: последний сегмент адреса, если он похож на картинку; иначе «photo.jpg» */
export function imageFileName(url: string): string {
  try {
    const seg = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '')
    return IMAGE_EXT.test(seg) ? seg : 'photo.jpg'
  } catch {
    return 'photo.jpg'
  }
}

/**
 * Адрес, по которому браузер сам скачает файл, а не откроет его во вкладке.
 *
 * Supabase Storage отдаёт `Content-Disposition: attachment`, если в адресе есть
 * `download`. Для чужих адресов такого рычага нет — возвращается исходный.
 */
export function imageDownloadUrl(url: string): string {
  try {
    const u = new URL(url)
    if (!u.pathname.includes('/storage/v1/object/')) return url
    u.searchParams.set('download', imageFileName(url))
    return u.toString()
  } catch {
    return url
  }
}
