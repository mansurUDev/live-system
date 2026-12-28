import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { MAX_SHOWS, SHOW_KINDS, premiumStyle, showKindLabel } from '../../constants'
import { copyText } from '../../logic/clipboard'
import { COVER_GAP_MS, fetchCover, sleep } from '../../logic/covers'
import { defaultWatchFilter, emptyText, isFinished, isStarted, visibleShows } from '../../logic/library'
import type { WatchFilter } from '../../logic/library'
import { useAuth } from '../../state/AuthProvider'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import { A } from '../../state/actions'
import { useContextMenu } from '../../hooks/useContextMenu'
import { useIsMobile } from '../../hooks/useIsMobile'
import { fs, btnGhostSm, C, chipBtn, input, LABEL, pageStyle, sectionLabel } from '../../theme'
import { ContextMenu } from '../ContextMenu'
import type { CtxEntry } from '../ContextMenu'
import { FinishModal } from '../modals/FinishModal'
import { KindModal } from '../modals/KindModal'
import { ShowModal } from '../modals/ShowModal'
import { TidyModal } from '../modals/TidyModal'
import { Empty, Shelf } from '../library/LibraryParts'
import { ShowCard } from '../library/ShowCard'
import { NowCard } from './NowCard'
import type { Show } from '../../types'
import { Icon } from '../shell/Icon'

type Finishing = { id: string; title: string } | null

/** Ниже этого числа фильтры — лишний шум: пролистать список глазами быстрее */
const FILTERS_FROM = 5

/**
 * Полка «на посмотреть» — фильмы, сериалы, дорамы и прочее ради удовольствия.
 * Отдельно от книг и учёбы, и по умолчанию спрятана из навигации: это раздел
 * для себя, а не для чужих глаз через плечо. Вход — из настроек или потайным
 * нажатием в шапке.
 */
export function WatchTab() {
  const { state, dispatch } = useData()
  const { code } = useAuth()
  const toast = useToast()
  const isMobile = useIsMobile()
  const lib = state.doc.lib

  const [openId, setOpenId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Show | null>(null)
  const [finishing, setFinishing] = useState<Finishing>(null)
  const menu = useContextMenu<Show>()
  const kindMenu = useContextMenu<string>()
  // null — модалка закрыта; { name: undefined } — новая категория
  const [kindForm, setKindForm] = useState<{ name?: string } | null>(null)
  const [query, setQuery] = useState('')
  // вкладка открывается на «Смотрю» — обычно возвращаешься досмотреть начатое;
  // при коротком списке фильтров нет и выбирать нечего
  const [filter, setFilter] = useState<WatchFilter>(() =>
    lib.shows.length >= FILTERS_FROM ? defaultWatchFilter(lib.shows) : { kind: null },
  )
  const [droppedOpen, setDroppedOpen] = useState(false)

  // цвета делятся со всей библиотекой, чтобы карточки не повторялись между вкладками
  const usedColors = [...lib.books, ...lib.courses, ...lib.videos, ...lib.shows].map((x) => x.color)

  // категории — самостоятельный список: пустая полка остаётся на месте, чип
  // исчезает только когда категорию удалили руками
  const kinds = lib.showKinds
  const premium = premiumStyle(state.doc.premiumStyle)

  // «Смотрю» и «Мой топ» не удаляются никогда — они не категории, а признак
  // самой записи; сбрасываем фильтр только если категорию убрали из списка
  const active: WatchFilter = useMemo(
    () => ('virtual' in filter || filter.kind === null || kinds.includes(filter.kind) ? filter : { kind: null }),
    [filter, kinds],
  )
  const isActive = (f: WatchFilter) =>
    'virtual' in f ? 'virtual' in active && active.virtual === f.virtual : !('virtual' in active) && active.kind === f.kind

  const shelves = useMemo(() => visibleShows(lib.shows, query, active), [lib.shows, query, active])

  // Начатое выносим наверх крупными карточками: к нему возвращаешься чаще
  // всего, и там же кнопка, которая двигает позицию одним нажатием. Из рядов
  // ниже эти записи убираются, иначе задвоятся. На полке «Просмотрено» ряда
  // нет: там нечего продолжать.
  const heroes = useMemo(
    () =>
      'virtual' in active && active.virtual === 'finished'
        ? []
        : [...shelves.top, ...shelves.rest].filter(isStarted).slice(0, 3),
    [active, shelves],
  )
  const heroIds = useMemo(() => new Set(heroes.map((s) => s.id)), [heroes])
  const top = shelves.top.filter((s) => !heroIds.has(s.id))
  const rest = shelves.rest.filter((s) => !heroIds.has(s.id))

  // Подбор обложек: по записи за раз, с паузой — у каталога аниме лимит на
  // частоту. Экран можно закрыть в любой момент: ссылка на живость обрывает
  // цикл, недобранные обложки найдутся в следующий заход.
  const [hunt, setHunt] = useState<{ done: number; total: number } | null>(null)
  const [tidyOpen, setTidyOpen] = useState(false)
  const alive = useRef(true)
  useEffect(() => () => {
    alive.current = false
  }, [])

  const withoutCover = lib.shows.filter((s) => !s.cover)

  const huntCovers = async () => {
    const list = withoutCover
    setHunt({ done: 0, total: list.length })
    let found = 0
    for (let i = 0; i < list.length && alive.current; i++) {
      const s = list[i]!
      const hit = await fetchCover(code, s.title, s.kind)
      if (!alive.current) return
      if (hit) {
        dispatch(A.setShowCover(s.id, hit.cover))
        found += 1
      }
      setHunt({ done: i + 1, total: list.length })
      if (i < list.length - 1) await sleep(COVER_GAP_MS)
    }
    if (!alive.current) return
    setHunt(null)
    toast(
      found
        ? `Обложки нашлись у ${found} из ${list.length}`
        : 'Ничего не нашлось — ссылку на обложку можно вставить руками',
    )
  }

  /** +1 серия, у фильма +10 минут — позиция двигается без раскрытия карточки */
  const bump = (s: Show) => {
    dispatch(A.saveShow(s.kind === 'film' ? { ...s, minute: s.minute + 10 } : { ...s, episode: s.episode + 1, minute: 0 }))
  }
  const showFilters = lib.shows.length >= FILTERS_FROM || lib.shows.some(isFinished)
  const nothingFound = !shelves.top.length && !shelves.rest.length && !shelves.dropped.length

  const copyLink = async (link: string) => {
    if (!link) return
    toast((await copyText(link)) ? 'Ссылка скопирована' : 'Не получилось скопировать — скопируй вручную')
  }

  const openAddShow = () => {
    if (lib.shows.length >= MAX_SHOWS) {
      toast('Слишком много в очереди — досмотри или убери лишние')
      return
    }
    setShowForm(true)
  }

  const toggleDrop = (s: Show) => {
    const { dropped, ...rest } = s
    dispatch(A.saveShow(dropped ? rest : { ...rest, dropped: true }))
    toast(dropped ? 'Вернул в очередь' : 'Уехало на полку «Не буду смотреть»')
  }

  const deleteShow = (s: Show) => {
    const index = lib.shows.findIndex((x) => x.id === s.id)
    dispatch(A.deleteLibItem('show', s.id))
    setOpenId(null)
    toast('Убрано из очереди', {
      action: { label: 'Отменить', onClick: () => dispatch(A.restore('shows', s, index)) },
    })
  }

  const card = (s: Show) => (
    <div key={s.id} className="ctx-target" {...menu.bind(s)}>
      <ShowCard
        show={s}
        premium={s.priority === 10 && !s.finishedAt ? state.doc.premiumStyle : null}
        open={openId === s.id}
        onToggle={() => setOpenId((cur) => (cur === s.id ? null : s.id))}
        onSave={(next) => dispatch(A.saveShow(next))}
        onCopyLink={() => copyLink(s.link)}
        onFinish={() => setFinishing({ id: s.id, title: s.title })}
        onUnfinish={() => unfinish(s)}
        onDrop={() => toggleDrop(s)}
        onDelete={() => deleteShow(s)}
      />
    </div>
  )

  const menuItems = (s: Show): CtxEntry[] =>
    s.finishedAt
      ? [
          { icon: 'pencil', label: 'Редактировать', onClick: () => setEditing(s) },
          { icon: 'undo', label: 'Вернуть в список', onClick: () => unfinish(s) },
          ...(s.link ? [{ icon: 'copy', label: 'Скопировать ссылку', onClick: () => copyLink(s.link) } satisfies CtxEntry] : []),
          'sep',
          { icon: 'trash', label: 'Убрать', danger: true, onClick: () => deleteShow(s) },
        ]
      : [
          { icon: 'pencil', label: 'Редактировать', onClick: () => setEditing(s) },
          { icon: 'check', label: 'Досмотрел', onClick: () => setFinishing({ id: s.id, title: s.title }) },
          ...(s.link ? [{ icon: 'copy', label: 'Скопировать ссылку', onClick: () => copyLink(s.link) } satisfies CtxEntry] : []),
          {
            icon: s.dropped ? 'undo' : 'x',
            label: s.dropped ? 'Вернуть в очередь' : 'Не хочу смотреть',
            onClick: () => toggleDrop(s),
          },
          'sep',
          { icon: 'trash', label: 'Убрать', danger: true, onClick: () => deleteShow(s) },
        ]

  const unfinish = (s: Show) => {
    dispatch(A.unfinishShow(s.id))
    toast('Снова в очереди — отметь позицию')
  }

  const deleteKind = (name: string) => {
    const used = lib.shows.filter((x) => x.kind === name).length
    if (used) {
      toast(`В категории ${used} ${used === 1 ? 'запись' : used < 5 ? 'записи' : 'записей'} — сначала перенеси или убери их`)
      return
    }
    const index = kinds.indexOf(name)
    dispatch(A.deleteShowKind(name))
    toast('Категория удалена', {
      action: { label: 'Отменить', onClick: () => dispatch(A.addShowKind(name, index)) },
    })
  }

  const kindMenuItems = (name: string): CtxEntry[] => [
    // встроенные виды переименовывать нечего: их подписи знает само приложение
    ...((SHOW_KINDS as readonly string[]).includes(name)
      ? []
      : [{ icon: 'pencil', label: 'Переименовать', onClick: () => setKindForm({ name }) } satisfies CtxEntry]),
    'sep' as const,
    { icon: 'trash', label: 'Удалить категорию', danger: true, onClick: () => deleteKind(name) },
  ]

  return (
    <main style={{ ...pageStyle(isMobile), display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Shelf
        title="Смотреть"
        subtitle="фильмы, сериалы, дорамы, аниме, мультфильмы и документальные — с позицией"
        onAdd={openAddShow}
      />
      {state.doc.hideWatch && (
        <div style={{ fontSize: fs(12.5), color: C.faint, lineHeight: 1.5 }}>
          Раздел спрятан из навигации — сюда ведёт только точка слева от заголовка. Показать его
          в общем списке можно в настройках.
        </div>
      )}
      {lib.shows.length ? (
        <>
          {showFilters && (
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти по названию"
              aria-label="Поиск по названию"
              style={{ ...input, marginTop: 0 }}
            />
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {/* живые полки идут первыми: к начатому возвращаешься чаще, чем к виду */}
              <button
                style={chipBtn(isActive({ virtual: 'watching' }), premium.a)}
                onClick={() => setFilter({ virtual: 'watching' })}
              >
                Смотрю
              </button>
              <button
                style={chipBtn(isActive({ virtual: 'top' }), premium.a)}
                onClick={() => setFilter({ virtual: 'top' })}
              >
                Мой топ
              </button>
              {kinds.map((k) => (
                <button
                  key={k}
                  className="ctx-target"
                  {...kindMenu.bind(k)}
                  style={chipBtn(isActive({ kind: k }), 'var(--accent)')}
                  onClick={() => setFilter({ kind: k })}
                >
                  {showKindLabel(k)}
                </button>
              ))}
              <button
                style={{ ...chipBtn(false, 'var(--accent)'), padding: '6px 10px' }}
                aria-label="Новая категория"
                title="Новая категория"
                onClick={() => setKindForm({})}
              >
                +
              </button>
              {/* «Все» — после видов: сначала выбор конкретного вида, сброс — в конце ряда */}
              <button style={chipBtn(isActive({ kind: null }), 'var(--accent)')} onClick={() => setFilter({ kind: null })}>
                Все
              </button>
              {/* «Просмотрено» — самым последним: это архив, в него заглядывают редко,
                  чтобы вспомнить название, а не каждый раз по пути к очереди */}
              <button
                style={chipBtn(isActive({ virtual: 'finished' }), premium.a)}
                onClick={() => setFilter({ virtual: 'finished' })}
              >
                Просмотрено
              </button>
            </div>

          {lib.shows.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {withoutCover.length > 0 && (
                <button
                  className="h-ghost h-press"
                  style={{ ...btnGhostSm, fontSize: fs(13) }}
                  disabled={hunt !== null}
                  onClick={() => void huntCovers()}
                >
                  {hunt
                    ? `Ищу обложки… ${hunt.done} из ${hunt.total}`
                    : `Подобрать обложки (${withoutCover.length})`}
                </button>
              )}
              <button
                className="h-ghost h-press"
                style={{ ...btnGhostSm, fontSize: fs(13) }}
                onClick={() => setTidyOpen(true)}
              >
                Навести порядок
              </button>
            </div>
          )}

          {heroes.length > 0 && (
            <section aria-label="Смотрю сейчас">
              <div style={{ ...sectionLabel, marginBottom: 10 }} className={LABEL}>
                Смотрю сейчас
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(min(100%, calc(320px * var(--fs, 1))), 1fr))', gap: 12 }}>
                {heroes.map((s, i) => (
                  <div key={s.id} className="ctx-target shelf-in" style={{ '--i': i, minWidth: 0 } as CSSProperties} {...menu.bind(s)}>
                    <NowCard
                      show={s}
                      isMobile={isMobile}
                      onBump={() => bump(s)}
                      onOpen={() => setOpenId((cur) => (cur === s.id ? null : s.id))}
                    />
                    {openId === s.id && (
                      <div style={{ marginTop: 10 }}>{card(s)}</div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {nothingFound ? (
            <Empty text={query.trim() ? 'Ничего не нашлось — попробуй другой запрос' : emptyText(active)} />
          ) : (
            <>
              {top.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: fs(11.5),
                      letterSpacing: '2px',
                      color: premium.a,
                      textTransform: 'uppercase',
                      marginBottom: 8,
                    }}
                  >
                    В первую очередь
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {top.map(card)}
                  </div>
                </div>
              )}

              {rest.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {rest.map(card)}
                </div>
              )}

              {shelves.dropped.length > 0 && (
                <div>
                  <button
                    onClick={() => setDroppedOpen((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      fontSize: fs(13),
                      color: C.faint,
                    }}
                  >
                    <Icon name={droppedOpen ? 'chevron-down' : 'chevron'} size={14} fluid /> Не буду смотреть ({shelves.dropped.length})
                  </button>
                  {droppedOpen && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, opacity: 0.65 }}>
                      {shelves.dropped.map(card)}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <Empty text="Сохрани название — посмотришь, когда будет время" />
      )}


      {kindMenu.state &&
        (() => {
          // категорию могли удалить с другого устройства, пока меню открыто
          const name = kinds.includes(kindMenu.state.data) ? kindMenu.state.data : null
          return name ? (
            <ContextMenu
              x={kindMenu.state.x}
              y={kindMenu.state.y}
              items={kindMenuItems(name)}
              onClose={kindMenu.close}
            />
          ) : null
        })()}

      {kindForm && (
        <KindModal
          initial={kindForm.name}
          existing={kinds}
          onCancel={() => setKindForm(null)}
          onSave={(name) => {
            if (kindForm.name) {
              dispatch(A.renameShowKind(kindForm.name, name))
              // фильтр держался за старое имя — переводим на новое
              setFilter((f) => ('virtual' in f || f.kind !== kindForm.name ? f : { kind: name }))
              toast('Переименовано')
            } else {
              dispatch(A.addShowKind(name))
              setFilter({ kind: name })
            }
            setKindForm(null)
          }}
        />
      )}

      {menu.state &&
        (() => {
          // меню держит снимок записи с момента открытия; действовать надо по
          // свежей — пока меню открыто, запись могла измениться или исчезнуть
          // при синхронизации, и старое тело затёрло бы чужие правки
          const fresh = lib.shows.find((x) => x.id === menu.state!.data.id)
          return fresh ? (
            <ContextMenu x={menu.state.x} y={menu.state.y} items={menuItems(fresh)} onClose={menu.close} />
          ) : null
        })()}

      {showForm && (
        <ShowModal
          shows={lib.shows}
          usedColors={usedColors}
          customKinds={kinds.filter((k) => !(SHOW_KINDS as readonly string[]).includes(k))}
          onCancel={() => setShowForm(false)}
          onSave={(show) => {
            dispatch(A.saveShow(show))
            setShowForm(false)
          }}
        />
      )}

      {editing && (
        <ShowModal
          shows={lib.shows}
          usedColors={usedColors}
          customKinds={kinds.filter((k) => !(SHOW_KINDS as readonly string[]).includes(k))}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={(edited) => {
            // модалка могла провисеть долго: позиция и рейтинг берутся из
            // свежей записи, из формы приходят только название, вид, цвет и ссылка
            const cur = lib.shows.find((x) => x.id === edited.id)
            dispatch(
              A.saveShow(
                cur
                  ? { ...cur, title: edited.title, kind: edited.kind, color: edited.color, link: edited.link }
                  : edited,
              ),
            )
            setEditing(null)
            toast('Сохранено')
          }}
        />
      )}

      {finishing && (
        <FinishModal
          title={finishing.title}
          hint="Останется в списке — на полке «Просмотрено», с рейтингом и ссылкой."
          onCancel={() => setFinishing(null)}
          onConfirm={(quote) => {
            dispatch(A.finishShow(finishing.id, quote))
            setFinishing(null)
            setOpenId(null)
            toast('Готово — теперь на полке «Просмотрено»')
          }}
        />
      )}

      {tidyOpen && <TidyModal onClose={() => setTidyOpen(false)} />}
    </main>
  )
}
