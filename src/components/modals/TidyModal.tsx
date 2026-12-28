import { useEffect, useState } from 'react'
import { COVER_GAP_MS, fetchCover, sleep } from '../../logic/covers'
import { findPairs, merge, worthRenaming } from '../../logic/tidy'
import type { Pair } from '../../logic/tidy'
import { useAuth } from '../../state/AuthProvider'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import { A } from '../../state/actions'
import { fs, btnAccent, btnGhost, C } from '../../theme'
import type { Show } from '../../types'
import { Icon } from '../shell/Icon'
import { Modal } from './Modal'

interface Rename {
  show: Show
  found: string
  cover: string
}

/**
 * «Навести порядок» в «Смотреть».
 *
 * Названия пишутся на слух — «Силачка до бон су», «институт исследования
 * картофеля дорама» — и потому не находятся обложки, а одна и та же дорама
 * заводится дважды. Окно сверяет список с каталогами и показывает, что
 * предлагает поправить.
 *
 * Главное правило: ничего не применяется само. Каждая строка — галочка,
 * рядом обложка найденного, чтобы было видно, ту ли вещь нашли. Молча
 * переписывать чужие названия нельзя: ошибка каталога тогда станет
 * ошибкой в данных.
 */
export function TidyModal({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useData()
  const { code } = useAuth()
  const toast = useToast()
  const shows = state.doc.lib.shows

  const [renames, setRenames] = useState<Rename[]>([])
  const [pairs] = useState<Pair[]>(() => findPairs(shows))
  const [off, setOff] = useState<Set<string>>(new Set())
  const [done, setDone] = useState(0)
  const [scanning, setScanning] = useState(true)

  // Сверяем по записи за раз, с паузой: у каталога аниме лимит на частоту.
  // Находки показываем сразу, не дожидаясь конца — список длинный.
  //
  // Флаг живёт внутри эффекта, а не в ref: в отладке React монтирует окно
  // дважды, и общий ref воскрешал первый проход — счётчик уходил за предел.
  useEffect(() => {
    let alive = true
    void (async () => {
      for (const s of shows) {
        const hit = await fetchCover(code, s.title, s.kind)
        if (!alive) return
        setDone((n) => n + 1)
        if (hit && worthRenaming(s.title, hit.title)) {
          setRenames((list) => [...list, { show: s, found: hit.title!.trim(), cover: hit.cover }])
        }
        await sleep(COVER_GAP_MS)
        if (!alive) return
      }
      setScanning(false)
    })()
    return () => {
      alive = false
    }
    // один проход на открытие окна
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flip = (key: string) =>
    setOff((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const apply = () => {
    let renamed = 0
    let merged = 0
    for (const r of renames) {
      if (off.has('r:' + r.show.id)) continue
      dispatch(A.renameShow(r.show.id, r.found))
      // раз уж нашли — заодно поставим обложку, если её не было
      if (!r.show.cover) dispatch(A.setShowCover(r.show.id, r.cover))
      renamed += 1
    }
    for (const p of pairs) {
      if (off.has('p:' + p.drop.id)) continue
      dispatch(A.mergeShows(merge(p.keep, p.drop), p.drop.id))
      merged += 1
    }
    onClose()
    toast(
      renamed || merged
        ? `Поправлено названий: ${renamed}, слито дублей: ${merged}`
        : 'Ничего не выбрано — всё осталось как было',
    )
  }

  const nothing = !scanning && renames.length === 0 && pairs.length === 0

  return (
    <Modal
      title="Навести порядок"
      width={520}
      onClose={onClose}
      footer={
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={btnGhost} onClick={onClose}>
            {nothing ? 'Закрыть' : 'Отмена'}
          </button>
          {renames.length + pairs.length > 0 && (
            <button className="h-accent" style={btnAccent} onClick={apply}>
              Применить
            </button>
          )}
        </div>
      }
    >
      <div style={{ fontSize: fs(14), color: C.muted, lineHeight: 1.5 }}>
        Сверяю названия с каталогами. Отмеченное будет применено, остальное останется как есть.
      </div>

      {scanning && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: fs(13.5), color: C.faint }}>
          <Icon name="spinner" size={15} style={{ animation: 'spin .9s linear infinite' }} />
          Проверено {done} из {shows.length}
        </div>
      )}

      {pairs.length > 0 && (
        <>
          <div style={label}>Похоже на дубли</div>
          {pairs.map((p) => (
            <Row key={p.drop.id} on={!off.has('p:' + p.drop.id)} onFlip={() => flip('p:' + p.drop.id)} cover={p.keep.cover ?? p.drop.cover}>
              <div style={{ fontSize: fs(14.5), color: C.textBright, fontWeight: 600 }}>{p.keep.title}</div>
              <div style={{ fontSize: fs(13), color: C.muted, marginTop: 2 }}>
                убрать «{p.drop.title}» — всё прожитое останется в первой
              </div>
            </Row>
          ))}
        </>
      )}

      {renames.length > 0 && (
        <>
          <div style={label}>Названия</div>
          {renames.map((r) => (
            <Row key={r.show.id} on={!off.has('r:' + r.show.id)} onFlip={() => flip('r:' + r.show.id)} cover={r.cover}>
              <div style={{ fontSize: fs(13), color: C.faint, textDecoration: 'line-through' }}>{r.show.title}</div>
              <div style={{ fontSize: fs(14.5), color: C.textBright, fontWeight: 600, marginTop: 2 }}>{r.found}</div>
            </Row>
          ))}
        </>
      )}

      {nothing && (
        <div style={{ marginTop: 14, fontSize: fs(14), color: C.faint }}>
          Поправить нечего — названия и так в порядке.
        </div>
      )}
    </Modal>
  )
}

function Row({
  on,
  onFlip,
  cover,
  children,
}: {
  on: boolean
  onFlip: () => void
  cover?: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onFlip}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        textAlign: 'left',
        padding: '9px 11px',
        marginTop: 8,
        borderRadius: 12,
        background: 'var(--surface2)',
        border: `1px solid ${on ? 'var(--accent)' : C.line}`,
        opacity: on ? 1 : 0.55,
        cursor: 'pointer',
        fontFamily: 'inherit',
      }}
    >
      <span style={{ flex: 'none', color: on ? 'var(--accent)' : C.faint }}>
        <Icon name={on ? 'check' : 'x'} size={17} />
      </span>
      {cover && (
        <img src={cover} alt="" style={{ width: 30, height: 45, objectFit: 'cover', borderRadius: 6, flex: 'none' }} />
      )}
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    </button>
  )
}

const label = {
  fontSize: fs(12),
  fontWeight: 700,
  letterSpacing: '.08em',
  textTransform: 'uppercase' as const,
  color: C.faint,
  margin: '16px 0 2px',
}
