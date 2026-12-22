import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { CAT_KEYS, CATS } from '../../constants'
import { money } from '../../logic/currency'
import { parseQuickAmounts } from '../../logic/normalize'
import { pct, typeLabel } from '../../logic/pct'
import { fmtD, num } from '../../logic/time'
import { fs,
  btnCancelSm,
  btnDeleteConfirm,
  btnDeleteLink,
  C,
  card,
  chipBtn,
  chipSquare,
  iconBtn,
  MONO,
} from '../../theme'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import { A } from '../../state/actions'
import { StepsList } from './StepsList'
import type { Category, CurrencyCode, Sector } from '../../types'
import { Icon } from '../shell/Icon'

const SLIDER_PAD = 14

interface Props {
  sector: Sector
  isMobile: boolean
  onClose: () => void
}

export function SectorPanel({ sector, isMobile, onClose }: Props) {
  const { state, dispatch } = useData()
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmHistoryId, setConfirmHistoryId] = useState<string | null>(null)
  const [editingQuick, setEditingQuick] = useState(false)
  const [quickText, setQuickText] = useState('')
  const dragging = useRef(false)
  const valueAtDragStart = useRef<number | null>(null)

  useEffect(() => {
    setConfirmHistoryId(null)
    setEditingQuick(false)
  }, [sector.id])

  const p = pct(sector)
  const done = sector.kind === 'steps' ? sector.steps.filter((t) => t.done).length : 0

  const applySliderValue = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const width = Math.max(1, rect.width - 2 * SLIDER_PAD)
    const x = Math.max(0, Math.min(e.clientX - rect.left - SLIDER_PAD, width))
    const value = Math.round(1 + (9 * x) / width)
    if (value !== sector.value) dispatch(A.setSphere(sector.id, value))
  }

  const onSliderDown = (e: PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* захват указателя не поддержан — перетаскивание всё равно работает */
    }
    dragging.current = true
    valueAtDragStart.current = sector.value
    applySliderValue(e)
  }

  const onSliderMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) applySliderValue(e)
  }

  // В историю пишем один раз — по отпусканию, иначе каждое движение мыши
  // оставляло бы там запись.
  const onSliderUp = () => {
    if (!dragging.current) return
    dragging.current = false
    if (valueAtDragStart.current !== sector.value) dispatch(A.commitSphere(sector.id))
  }

  const addCustomAmount = () => {
    const parsed = parseFloat(amount.replace(',', '.').replace('−', '-'))
    if (!Number.isFinite(parsed) || parsed === 0) {
      toast('Введи число, например 30 или −10')
      return
    }
    dispatch(A.addAmount(sector.id, parsed))
    setAmount('')
  }

  const archive = () => {
    dispatch(A.archiveSector(sector.id))
    toast('Записано в архив — место на колесе свободно')
    onClose()
  }

  const remove = () => {
    const index = state.doc.sectors.findIndex((x) => x.id === sector.id)
    dispatch(A.removeSector(sector.id))
    toast('Убрано с колеса', {
      action: { label: 'Отменить', onClick: () => dispatch(A.restore('sectors', sector, index)) },
    })
    onClose()
  }

  const sliderFraction = sector.kind === 'sphere' ? (Math.max(1, Math.min(10, sector.value)) - 1) / 9 : 0

  const panelStyle: CSSProperties = isMobile
    ? card({
        position: 'fixed',
        left: 10,
        right: 10,
        // над домашней полосой телефона, если она есть
        bottom: 'calc(10px + env(safe-area-inset-bottom))',
        zIndex: 60,
        maxHeight: '64vh',
        overflow: 'auto',
        padding: '15px 17px',
        // панель лежит поверх колеса — ей нужен фон листа, а не полупрозрачной карточки
        background: 'var(--sheet-bg)',
        border: 'var(--sheet-border)',
        backdropFilter: 'var(--sheet-blur)',
        WebkitBackdropFilter: 'var(--sheet-blur)',
        overscrollBehavior: 'contain',
        boxShadow: '0 -10px 40px rgba(0,0,0,.55)',
        animation: 'sheetUp .28s ease',
      })
    : card({
        flex: '0 0 375px',
        width: 375,
        position: 'sticky',
        top: 16,
        maxHeight: 'calc(100vh - 32px)',
        overflow: 'auto',
        padding: '15px 17px',
        boxShadow: '0 14px 40px rgba(0,0,0,.4)',
      })

  return (
    <aside style={panelStyle}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <span style={chipSquare(sector.color)} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: fs(19), fontWeight: 600, lineHeight: 1.15, color: C.textBright, overflowWrap: 'anywhere' }}>
            {sector.name}
          </div>
          <div style={{ fontSize: fs(12), letterSpacing: '1px', color: C.dim, textTransform: 'uppercase', marginTop: 2 }}>
            {typeLabel(sector.kind)}
          </div>
        </div>
        <button className="h-ghost-bright" style={iconBtn()} onClick={onClose} aria-label="Закрыть панель">
          <Icon name="x" size={18} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '12px 0 6px' }}>
        <div style={{ fontFamily: MONO, fontSize: fs(34), fontWeight: 600, lineHeight: 1, color: C.textBright }}>
          {p}%
        </div>
        <div style={{ fontSize: fs(13.5), color: C.muted }}>
          {sector.kind === 'sphere'
            ? `оценка ${sector.value} из 10`
            : sector.kind === 'number'
              ? sector.isMoney
                ? `${money(sector.current, sector.unit as CurrencyCode)} из ${money(sector.target, sector.unit as CurrencyCode)}`
                : `${num(sector.current)} из ${num(sector.target)}${sector.unit ? ' ' + sector.unit : ''}`
              : `${done} из ${sector.steps.length} этапов`}
        </div>
      </div>

      <div
        style={{
          height: 10,
          borderRadius: 5,
          background: 'color-mix(in srgb, var(--muted) 12%, transparent)',
          border: '1px solid color-mix(in srgb, var(--muted) 15%, transparent)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: p + '%',
            transition: 'width .55s cubic-bezier(.3,.8,.35,1)',
            background: `linear-gradient(90deg,${sector.color}66,${sector.color})`,
            boxShadow: `0 0 12px ${sector.color}66`,
            borderRadius: 4,
          }}
        />
      </div>

      {sector.kind === 'sphere' && (
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: fs(14), color: C.textSoft }}>Насколько тебя устраивает эта сфера?</div>
          <div
            onPointerDown={onSliderDown}
            onPointerMove={onSliderMove}
            onPointerUp={onSliderUp}
            onPointerCancel={onSliderUp}
            style={{ position: 'relative', height: 32, touchAction: 'none', cursor: 'pointer', margin: '8px 2px 0' }}
          >
            <div
              style={{
                position: 'absolute',
                left: 14,
                right: 14,
                top: 14,
                height: 4,
                borderRadius: 2,
                background: 'color-mix(in srgb, var(--muted) 20%, transparent)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 14,
                top: 14.5,
                height: 3,
                width: `calc(${sliderFraction.toFixed(3)} * (100% - 28px))`,
                background: `linear-gradient(90deg,${sector.color}88,${sector.color})`,
                boxShadow: `0 0 8px ${sector.color}88`,
                borderRadius: 2,
                pointerEvents: 'none',
                transition: 'width .12s',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 6,
                left: `calc(14px + ${sliderFraction.toFixed(3)} * (100% - 28px))`,
                width: 20,
                height: 20,
                marginLeft: -10,
                borderRadius: '50%',
                background: 'var(--input-bg)',
                border: `2px solid ${sector.color}`,
                boxShadow: `0 0 12px ${sector.color}99`,
                pointerEvents: 'none',
                transition: 'left .12s',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '0 10px',
              fontFamily: MONO,
              fontSize: fs(11),
              color: C.faint,
            }}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 10 }}>
            <button className="h-ghost-bright" style={stepBtn} onClick={() => dispatch(A.stepSphere(sector.id, -1))}>
              −
            </button>
            <div style={{ fontFamily: MONO, fontSize: fs(24), fontWeight: 600, minWidth: 86, textAlign: 'center', color: C.textBright }}>
              {sector.value} / 10
            </div>
            <button className="h-ghost-bright" style={stepBtn} onClick={() => dispatch(A.stepSphere(sector.id, 1))}>
              +
            </button>
          </div>
        </div>
      )}

      {sector.kind === 'number' && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: fs(14), color: C.textSoft }}>
            {sector.isMoney ? (
              <>
                Сейчас: {money(sector.current, sector.unit as CurrencyCode)} · осталось{' '}
                {money(Math.max(0, sector.target - sector.current), sector.unit as CurrencyCode)}
              </>
            ) : (
              <>
                Сейчас: {num(sector.current)}
                {sector.unit ? ' ' + sector.unit : ''} · осталось {num(Math.max(0, sector.target - sector.current))}
                {sector.unit ? ' ' + sector.unit : ''}
              </>
            )}
          </div>

          {editingQuick ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <input
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    dispatch(A.setQuickAmounts(sector.id, parseQuickAmounts(quickText)))
                    setEditingQuick(false)
                  }
                }}
                type="text"
                inputMode="decimal"
                placeholder="10, 50, 100"
                autoFocus
                style={{
                  fontFamily: 'inherit',
                  fontSize: fs(14),
                  color: 'var(--text)',
                  background: C.inputBg,
                  border: '1px solid color-mix(in srgb, var(--muted) 25%, transparent)',
                  borderRadius: 9,
                  padding: '7px 11px',
                  outline: 'none',
                  flex: 1,
                  minWidth: 0,
                  boxSizing: 'border-box',
                }}
              />
              <button
                style={{ ...btnCancelSm, fontSize: fs(13), borderRadius: 9, padding: '7px 12px' }}
                onClick={() => {
                  dispatch(A.setQuickAmounts(sector.id, parseQuickAmounts(quickText)))
                  setEditingQuick(false)
                }}
              >
                <Icon name="check" size={15} stroke={2.6} />
              </button>
              <button
                style={{ ...btnCancelSm, fontSize: fs(13), borderRadius: 9, padding: '7px 12px' }}
                onClick={() => setEditingQuick(false)}
              >
                <Icon name="x" size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
              {sector.quickAmounts.map((n) => (
                <button
                  key={n}
                  className="h-amount"
                  style={amountBtn}
                  onClick={() => dispatch(A.addAmount(sector.id, n))}
                >
                  +{num(n)}
                </button>
              ))}
              <button
                className="h-ghost-bright"
                style={iconBtn(26)}
                aria-label="Настроить кнопки быстрого добавления"
                onClick={() => {
                  setQuickText(sector.quickAmounts.join(', '))
                  setEditingQuick(true)
                }}
              >
                <Icon name="pencil" size={14} fluid />
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 9 }}>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addCustomAmount()
              }}
              type="text"
              inputMode="decimal"
              placeholder="своё число, напр. 30 или −10"
              style={{
                fontFamily: 'inherit',
                fontSize: fs(14.5),
                color: 'var(--text)',
                background: C.inputBg,
                border: '1px solid color-mix(in srgb, var(--muted) 25%, transparent)',
                borderRadius: 9,
                padding: '8px 11px',
                outline: 'none',
                flex: 1,
                minWidth: 0,
                boxSizing: 'border-box',
              }}
            />
            <button
              className="h-ghost-bright"
              style={{ ...btnCancelSm, fontSize: fs(14), borderRadius: 9, padding: '8px 13px' }}
              onClick={addCustomAmount}
            >
              Добавить
            </button>
          </div>
        </div>
      )}

      {sector.kind === 'steps' && (
        <StepsList sector={sector} onToggle={(stepId) => dispatch(A.toggleStep(sector.id, stepId))} />
      )}

      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: fs(11), letterSpacing: '2px', color: C.dim, textTransform: 'uppercase' }}>
          Категория времени
        </div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 7 }}>
          {catOptions.map((o) => (
            <button
              key={o.key ?? 'none'}
              style={chipBtn(sector.cat === o.key, o.key ? CATS[o.key].color : 'var(--muted)')}
              onClick={() => dispatch(A.setSectorCat(sector.id, o.key))}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {sector.kind !== 'sphere' && p >= 100 && (
        <button
          className="h-bright"
          style={{
            marginTop: 14,
            width: '100%',
            fontFamily: 'inherit',
            fontSize: fs(14.5),
            fontWeight: 600,
            color: '#04121a',
            cursor: 'pointer',
            padding: '10px 14px',
            borderRadius: 10,
            border: `1px solid ${sector.color}aa`,
            background: `linear-gradient(180deg,${sector.color},${sector.color}bb)`,
            boxShadow: `0 0 16px ${sector.color}55`,
          }}
          onClick={archive}
        >
          Отправить в архив достижений
        </button>
      )}

      <div style={{ marginTop: 16, borderTop: '1px dashed color-mix(in srgb, var(--muted) 25%, transparent)', paddingTop: 10 }}>
        <div style={{ fontSize: fs(11), letterSpacing: '2px', color: C.dim, textTransform: 'uppercase' }}>
          История изменений
        </div>
        {sector.history.length ? (
          <div style={{ maxHeight: 180, overflow: 'auto', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {sector.history.slice(0, 14).map((h) => (
              <div key={h.id} style={{ display: 'flex', gap: 10, fontSize: fs(13), alignItems: 'baseline' }}>
                <span style={{ fontFamily: MONO, color: C.faint, flex: 'none', minWidth: 86 }}>{fmtD(h.d)}</span>
                <span style={{ color: C.textSoft, overflowWrap: 'anywhere', flex: 1 }}>{h.label || h.p + '%'}</span>
                {confirmHistoryId === h.id ? (
                  <span style={{ display: 'flex', gap: 5, flex: 'none' }}>
                    <button
                      style={{ ...btnDeleteConfirm, fontSize: fs(11), padding: '2px 8px' }}
                      onClick={() => {
                        const index = sector.history.findIndex((x) => x.id === h.id)
                        dispatch(A.deleteHistoryEntry(sector.id, h.id))
                        setConfirmHistoryId(null)
                        toast('Запись истории удалена', {
                          action: {
                            label: 'Отменить',
                            onClick: () => dispatch(A.restoreHistory(sector.id, h, index)),
                          },
                        })
                      }}
                    >
                      <Icon name="check" size={12} stroke={2.6} />
                    </button>
                    <button
                      style={{ ...btnCancelSm, fontSize: fs(11), padding: '2px 8px' }}
                      onClick={() => setConfirmHistoryId(null)}
                    >
                      <Icon name="x" size={11} />
                    </button>
                  </span>
                ) : (
                  <button
                    className="h-ghost-bright"
                    style={{ ...btnDeleteLink, flex: 'none', fontSize: fs(12), padding: '2px 4px' }}
                    aria-label="Удалить запись"
                    onClick={() => setConfirmHistoryId(h.id)}
                  >
                    <Icon name="x" size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: fs(13), color: C.faint, marginTop: 5 }}>Записей пока нет</div>
        )}
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        {confirmDelete ? (
          <>
            <span style={{ fontSize: fs(13), color: C.danger }}>Точно удалить?</span>
            <button style={btnDeleteConfirm} onClick={remove}>
              Да, удалить
            </button>
            <button style={btnCancelSm} onClick={() => setConfirmDelete(false)}>
              Отмена
            </button>
          </>
        ) : (
          <button style={{ ...btnDeleteLink, opacity: 0.85 }} onClick={() => setConfirmDelete(true)}>
            Убрать с колеса
          </button>
        )}
      </div>
    </aside>
  )
}

const catOptions: { key: Category | null; label: string }[] = [
  { key: null, label: 'нет' },
  ...CAT_KEYS.map((k) => ({ key: k, label: CATS[k].label.toLowerCase() })),
]

const stepBtn: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(18),
  lineHeight: 1,
  color: 'var(--text-soft)',
  background: 'color-mix(in srgb, var(--muted) 8%, transparent)',
  border: '1px solid color-mix(in srgb, var(--muted) 30%, transparent)',
  borderRadius: 9,
  width: 34,
  height: 34,
  cursor: 'pointer',
}

const amountBtn: CSSProperties = {
  fontFamily: MONO,
  fontSize: fs(14),
  fontWeight: 600,
  color: C.cyanPale,
  background: 'color-mix(in srgb, var(--accent) 10%, transparent)',
  border: '1px solid color-mix(in srgb, var(--accent-bright) 40%, transparent)',
  borderRadius: 9,
  padding: '7px 16px',
  cursor: 'pointer',
}
