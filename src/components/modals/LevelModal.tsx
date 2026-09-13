import { useState } from 'react'
import { MAX_LEVEL_TEXT } from '../../constants'
import { A } from '../../state/actions'
import { useData } from '../../state/DataProvider'
import { btnAccent, btnGhost, C, chipBtn, errText, fieldLabel, input } from '../../theme'
import { Modal } from './Modal'

const TESTS = ['EF SET', 'Пробный созвон', 'Письмо заказчику', 'Cambridge test']

/** Замер уровня английского: дата, чем мерил, что вышло */
export function LevelModal({ today, onClose }: { today: string; onClose: () => void }) {
  const { dispatch } = useData()
  const [d, setD] = useState(today)
  const [test, setTest] = useState(TESTS[0]!)
  const [custom, setCustom] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const testName = test === 'other' ? custom.trim() : test

  const save = () => {
    if (!result.trim()) {
      setError('Запиши результат — «A2», «B1 (54)» или «20 минут без переводчика»')
      return
    }
    if (!testName) {
      setError('Чем мерил?')
      return
    }
    dispatch(A.saveLevel(A.newLevel(d, testName.slice(0, MAX_LEVEL_TEXT), result.trim().slice(0, MAX_LEVEL_TEXT))))
    onClose()
  }

  return (
    <Modal
      title="Замер уровня"
      width={420}
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 16 }}>
          <button style={btnGhost} onClick={onClose}>
            Отмена
          </button>
          <button className="h-accent" style={btnAccent} onClick={save}>
            Сохранить
          </button>
        </div>
      }
    >
      <div style={{ marginTop: 12 }}>
        <div style={fieldLabel}>Дата</div>
        <input type="date" value={d} onChange={(e) => setD(e.target.value)} style={input} />
      </div>
      <div style={{ marginTop: 12 }}>
        <div style={fieldLabel}>Чем мерил</div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 6 }}>
          {TESTS.map((t) => (
            <button key={t} style={chipBtn(test === t, C.accent)} onClick={() => setTest(t)}>
              {t}
            </button>
          ))}
          <button style={chipBtn(test === 'other', C.accent)} onClick={() => setTest('other')}>
            другое
          </button>
        </div>
        {test === 'other' && (
          <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Например: диктант" maxLength={MAX_LEVEL_TEXT} style={input} />
        )}
      </div>
      <div style={{ marginTop: 12 }}>
        <div style={fieldLabel}>Результат</div>
        <input
          value={result}
          onChange={(e) => {
            setResult(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
          }}
          autoFocus
          placeholder="A2, B1 (54), 20 минут без переводчика"
          maxLength={MAX_LEVEL_TEXT}
          style={input}
        />
      </div>
      {error && <div style={errText}>{error}</div>}
    </Modal>
  )
}
