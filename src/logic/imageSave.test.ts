import { describe, expect, it } from 'vitest'
import { imageDownloadUrl, imageFileName } from './imageSave'

const STORED = 'https://abc.supabase.co/storage/v1/object/public/media/user/8f1c-22.jpg'

describe('сохранение своего фото', () => {
  it('имя файла — последний сегмент адреса', () => {
    expect(imageFileName(STORED)).toBe('8f1c-22.jpg')
    expect(imageFileName('https://example.com/a/b/Фото%201.PNG?x=1')).toBe('Фото 1.PNG')
  })

  it('у адреса без имени картинки — запасное имя', () => {
    expect(imageFileName('https://example.com/image?id=5')).toBe('photo.jpg')
    expect(imageFileName('https://example.com/')).toBe('photo.jpg')
    expect(imageFileName('не адрес')).toBe('photo.jpg')
  })

  it('хранилище получает просьбу отдать файл вложением', () => {
    expect(imageDownloadUrl(STORED)).toBe(STORED + '?download=8f1c-22.jpg')
  })

  it('чужой адрес остаётся как был: рычага «скачать» у него нет', () => {
    expect(imageDownloadUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg')
    expect(imageDownloadUrl('не адрес')).toBe('не адрес')
  })
})
