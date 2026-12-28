import { useState } from 'react'
import { readCopy } from '../../logic/copies'
import { fmtD, hhmm } from '../../logic/time'
import { useAuth } from '../../state/AuthProvider'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import { A } from '../../state/actions'
import { backupCurrent, exportFile } from '../../state/storage'
import { useWeeklyCopy } from '../../hooks/useWeeklyCopy'
import { fs, btnAccent, btnGhost, btnGhostSm, C } from '../../theme'
import type { Doc } from '../../types'
import { Icon } from '../shell/Icon'
import { ImportConfirmModal } from './ImportConfirmModal'
import { Modal } from './Modal'

/**
 * Свои копии данных.
 *
 * Приложение откладывает копию раз в неделю само; здесь видно, какие есть, и
 * отсюда можно вернуться к любой или скачать файл. Возврат идёт через то же
 * подтверждение, что и импорт: он затирает всё, и спросить об этом нужно
 * ровно так же.
 */
export function CopiesModal({ onClose }: { onClose: () => void }) {
  const { copies, saving, saveNow } = useWeeklyCopy()
  const { state, dispatch } = useData()
  const { code } = useAuth()
  const toast = useToast()
  const [pending, setPending] = useState<Doc | null>(null)
  const now = Date.now()

  const restore = async (at: number) => {
    const doc = await readCopy(at)
    if (!doc) return toast('Копию не удалось прочитать')
    setPending(doc)
  }

  const apply = () => {
    if (!pending) return
    backupCurrent(code)
    dispatch(A.replaceDoc(pending))
    setPending(null)
    onClose()
    toast('Данные восстановлены из копии')
  }

  return (
    <>
      {pending && <ImportConfirmModal doc={pending} from="copy" onCancel={() => setPending(null)} onConfirm={apply} />}
      <Modal
        title="Свои копии"
        width={460}
        onClose={onClose}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button style={btnGhost} onClick={onClose}>
              Закрыть
            </button>
            <button className="h-accent" style={btnAccent} onClick={() => void saveNow()} disabled={saving}>
              {saving ? 'Делаю…' : 'Сделать копию сейчас'}
            </button>
          </div>
        }
      >
        <div style={{ fontSize: fs(14), color: C.muted, lineHeight: 1.5 }}>
          Копия откладывается раз в неделю на это устройство, хранятся четыре последних. Это защита от сбоя облака,
          а не замена файлу: настоящий бэкап — «Скачать файл».
        </div>

        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {copies.length === 0 && (
            <div style={{ fontSize: fs(14), color: C.faint }}>Копий пока нет — первая появится сама.</div>
          )}
          {copies.map((c) => (
            <div
              key={c.at}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 12,
                background: 'var(--surface2)',
                border: `1px solid ${C.line}`,
              }}
            >
              <Icon name="database" size={17} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {/* со временем: в один день копий может быть две — своя и недельная */}
                <div style={{ fontSize: fs(14.5), fontWeight: 600, color: C.textBright }}>
                  {fmtD(c.at, now)}, {hhmm(c.at)}
                </div>
                <div style={{ fontSize: fs(12.5), color: C.faint }}>{Math.round(c.bytes / 1024)} КБ</div>
              </div>
              <button style={btnGhostSm} onClick={() => void restore(c.at)}>
                Вернуться к ней
              </button>
            </div>
          ))}
        </div>

        <button
          style={{ ...btnGhostSm, marginTop: 14 }}
          onClick={() => toast(exportFile(state.doc) ? 'Файл с копией сохранён' : 'Не получилось сохранить файл')}
        >
          Скачать файл
        </button>
      </Modal>
    </>
  )
}
