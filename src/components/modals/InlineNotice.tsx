import { iconBtn, noticeBox } from '../../theme'
import { Icon } from '../shell/Icon'

interface Props {
  text: string
  onClose: () => void
}

/**
 * Сообщение внутри формы, которое не исчезает само: тост человек может не
 * успеть прочитать, а здесь речь о том, почему запись не сохранилась. Уходит
 * только по крестику или вместе с закрытой формой.
 */
export function InlineNotice({ text, onClose }: Props) {
  return (
    <div role="status" style={noticeBox}>
      <span style={{ flex: 1, overflowWrap: 'anywhere' }}>{text}</span>
      <button style={{ ...iconBtn(22), flex: 'none' }} aria-label="Скрыть" onClick={onClose}>
        <Icon name="x" size={13} />
      </button>
    </div>
  )
}
