import { Modal } from './Modal'
import { fs, btnAccent, btnGhost, C } from '../../theme'
import { plural } from '../../logic/time'
import type { Doc } from '../../types'

interface Props {
  doc: Doc
  onCancel: () => void
  onConfirm: () => void
  /** откуда приедут данные: файл или своя копия — меняются только слова */
  from?: 'file' | 'copy'
}

/**
 * Импорт затирает всё содержимое, поэтому спрашиваем подтверждение и показываем,
 * что именно приедет. Предыдущее состояние перед заменой уходит в резервный ключ.
 */
export function ImportConfirmModal({ doc, onCancel, onConfirm, from = 'file' }: Props) {
  const copy = from === 'copy'
  const sectors = doc.sectors.length
  const entries = doc.entries.length
  const acts = doc.acts.length
  const archive = doc.archive.length

  return (
    <Modal
      title={copy ? 'Вернуться к копии?' : 'Заменить данные?'}
      width={460}
      onClose={onCancel}
      footer={
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={btnGhost} onClick={onCancel}>
            Отмена
          </button>
          <button className="h-accent" style={btnAccent} onClick={onConfirm}>
            {copy ? 'Вернуться' : 'Импортировать'}
          </button>
        </div>
      }
    >
      <div style={{ marginTop: 12, fontSize: fs(14.5), color: C.textSoft, lineHeight: 1.5 }}>
        {copy ? 'В копии' : 'Из файла приедет'}: на колесе — {sectors}, {entries}{' '}
        {plural(entries, 'запись', 'записи', 'записей')} времени, {acts}{' '}
        {plural(acts, 'кнопка', 'кнопки', 'кнопок')}
        {archive > 0 && `, ${archive} в архиве`}.
      </div>
      <div style={{ marginTop: 10, fontSize: fs(13), color: C.faint, lineHeight: 1.5 }}>
        Текущие данные будут заменены. Их копия сохранится в браузере под отдельным ключом — на
        случай, если {copy ? 'возврат' : 'импорт'} окажется ошибкой.
      </div>
    </Modal>
  )
}
