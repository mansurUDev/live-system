import { useMemo, useRef, useState } from 'react'
import { IDEA_CATEGORY_FALLBACK, MAX_EXPENSE_NAME, MAX_IDEAS, MAX_ONETIME } from '../../constants'
import { useAuth } from '../../state/AuthProvider'
import { useData } from '../../state/DataProvider'
import { useToast } from '../../state/ToastProvider'
import { deleteImage } from '../../state/media'
import { A } from '../../state/actions'
import { useContextMenu } from '../../hooks/useContextMenu'
import { useIsMobile } from '../../hooks/useIsMobile'
import { useListDrag } from '../../hooks/useListDrag'
import { ideaCategories } from '../../logic/ideaCategories'
import { moveIdeaTo } from '../../logic/ideaOrder'
import { fs, btnAccent, C, chipBtn, pageStyle, plainCard } from '../../theme'
import { ContextMenu } from '../ContextMenu'
import type { CtxEntry } from '../ContextMenu'
import { ExpenseModal } from '../modals/ExpenseModal'
import { IdeaCategoriesModal } from '../modals/IdeaCategoriesModal'
import { IdeaModal } from '../modals/IdeaModal'
import { Icon } from '../shell/Icon'
import { IdeaCard } from './IdeaCard'
import type { Idea } from '../../types'

type Editing = { idea: Idea | null } | null
type ToExpense = { idea: Idea } | null
/** окно «Категории»: с какой категории открыли и не помечена ли она сразу на удаление */
type CatForm = { focus?: string; removing?: string } | null

export function IdeasTab() {
  const { state, dispatch } = useData()
  const { code } = useAuth()
  const toast = useToast()
  const isMobile = useIsMobile()
  const ideas = state.doc.ideas

  const [filter, setFilter] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [toExpense, setToExpense] = useState<ToExpense>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [catForm, setCatForm] = useState<CatForm>(null)
  const menu = useContextMenu<Idea>()
  const catMenu = useContextMenu<string>()

  const catStats = useMemo(() => ideaCategories(ideas), [ideas])
  const categories = catStats.map((c) => c.name)
  // категорию могли переименовать или опустошить (в том числе с другого
  // устройства) — фильтр по исчезнувшей показывал бы пустой список без выхода
  const active = filter !== null && categories.includes(filter) ? filter : null
  const visible = active ? ideas.filter((i) => i.category === active) : ideas
  const scope = useMemo(() => visible.map((i) => i.id), [visible])

  const listRef = useRef<HTMLDivElement | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)

  const drag = useListDrag({
    ids: scope,
    scopeRef: listRef,
    ghostRef,
    onDrop: (id, index) => dispatch(A.moveIdea(id, index, scope)),
  })

  // Пока карточку тянут, список показывает итог заранее — той же функцией,
  // которой потом сработает редьюсер, поэтому превью и результат не разойдутся.
  const shown = useMemo(() => {
    if (!drag) return visible
    const moved = moveIdeaTo(visible, scope, drag.id, drag.index)
    return active ? moved.filter((i) => i.category === active) : moved
  }, [visible, scope, drag, active])

  const dragged = drag ? ideas.find((i) => i.id === drag.id) : null

  const openAdd = () => {
    if (ideas.length >= MAX_IDEAS) {
      toast('Слишком много идей — убери лишние')
      return
    }
    setEditing({ idea: null })
  }

  /**
   * Покупку из идеи можно запланировать расходом в «Финансах»: сумму и дату
   * спрашивает та же форма, что и там. Идея при этом остаётся как была — у
   * расхода нет места под текст, ссылки и фото, а «воплощена» значит «сделано»,
   * а не «заложено в бюджет». Действие живёт в меню карточки, а не кнопкой на
   * каждой: большинству идей оно не нужно.
   */
  const openToExpense = (idea: Idea) => {
    if (state.doc.fin.oneTime.length >= MAX_ONETIME) {
      toast('Слишком много запланированных расходов — убери лишние')
      return
    }
    setToExpense({ idea })
  }

  const deleteIdea = (idea: Idea) => {
    const index = ideas.findIndex((x) => x.id === idea.id)
    dispatch(A.deleteIdea(idea.id))
    setDeleteId(null)
    // фото удаляем не сразу: пока висит «Отменить», картинки должны быть живы,
    // иначе вернувшаяся идея показывала бы битые ссылки
    const wipe = window.setTimeout(() => idea.images.forEach((url) => void deleteImage(code, url)), 6500)
    toast('Идея убрана', {
      action: {
        label: 'Отменить',
        onClick: () => {
          window.clearTimeout(wipe)
          dispatch(A.restore('ideas', idea, index))
        },
      },
    })
  }

  const menuItems = (idea: Idea): CtxEntry[] => [
    { icon: idea.pinned ? 'star-off' : 'star', label: idea.pinned ? 'Открепить' : 'Закрепить наверху', onClick: () => dispatch(A.toggleIdeaPin(idea.id)) },
    { icon: 'pencil', label: 'Редактировать', onClick: () => setEditing({ idea }) },
    { icon: 'check', label: idea.done ? 'Вернуть в работу' : 'Воплощена', onClick: () => dispatch(A.saveIdea({ ...idea, done: !idea.done })) },
    'sep',
    { icon: 'money', label: 'Запланировать расход', onClick: () => openToExpense(idea) },
    'sep',
    { icon: 'trash', label: 'Удалить', danger: true, onClick: () => deleteIdea(idea) },
  ]

  return (
    <main style={{ ...pageStyle(isMobile), display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: fs(17), fontWeight: 600, color: C.textBright }}>Идеи</div>
          <div style={{ fontSize: fs(13), color: C.dim, marginTop: 2 }}>заметки, фото и ссылки на будущее</div>
        </div>
        <div style={{ flex: 1 }} />
        <button className="h-accent" style={{ ...btnAccent, fontSize: fs(13.5), padding: '8px 14px' }} onClick={openAdd}>
          + Идея
        </button>
      </div>

      {categories.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button style={chipBtn(active === null, 'var(--accent)')} onClick={() => setFilter(null)}>
            все
          </button>
          {categories.map((c) => (
            <button
              key={c}
              className="ctx-target"
              {...catMenu.bind(c)}
              style={chipBtn(active === c, 'var(--accent)')}
              onClick={() => setFilter(c)}
            >
              {c}
            </button>
          ))}
          <button
            style={{ ...chipBtn(false, 'var(--accent)'), padding: '6px 10px', display: 'inline-flex', alignItems: 'center' }}
            aria-label="Изменить категории"
            title="Изменить категории"
            onClick={() => setCatForm({})}
          >
            <Icon name="pencil" size={14} fluid />
          </button>
        </div>
      )}

      {visible.length ? (
        <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {shown.map((idea) => (
            <div
              key={idea.id}
              data-drag-id={idea.id}
              className="ctx-target"
              {...menu.bind(idea)}
              style={{
                // сама карточка остаётся в потоке и держит высоту, но пока её
                // тянут — она бледная, а «настоящая» едет за пальцем призраком
                opacity: drag?.id === idea.id ? 0.25 : 1,
                transition: 'opacity .12s ease',
              }}
            >
            <IdeaCard
              idea={idea}
              confirmingDelete={deleteId === idea.id}
              onToggleDone={() => dispatch(A.saveIdea({ ...idea, done: !idea.done }))}
              onTogglePin={() => dispatch(A.toggleIdeaPin(idea.id))}
              onToggleCheck={(checkId) =>
                dispatch(
                  A.saveIdea({
                    ...idea,
                    checklist: idea.checklist.map((c) => (c.id === checkId ? { ...c, done: !c.done } : c)),
                  }),
                )
              }
              onEdit={() => setEditing({ idea })}
              onAskDelete={() => setDeleteId(idea.id)}
              onCancelDelete={() => setDeleteId(null)}
              onDelete={() => deleteIdea(idea)}
            />
            </div>
          ))}
        </div>
      ) : (
        <div style={plainCard({ padding: 18, color: C.faint, fontSize: fs(14) })}>
          {active ? 'В этой категории пока пусто' : 'Сохрани первую идею — с фото или ссылкой, если есть'}
        </div>
      )}

      {dragged && drag && (
        <div
          ref={ghostRef}
          style={{
            position: 'fixed',
            left: drag.grabRect.left,
            top: drag.grabRect.top,
            width: drag.grabRect.width,
            pointerEvents: 'none',
            zIndex: 60,
            opacity: 0.95,
            filter: 'drop-shadow(0 10px 24px rgba(0,0,0,.55))',
          }}
        >
          <IdeaCard
            idea={dragged}
            confirmingDelete={false}
            onToggleDone={() => {}}
            onTogglePin={() => {}}
            onToggleCheck={() => {}}
            onEdit={() => {}}
            onAskDelete={() => {}}
            onCancelDelete={() => {}}
            onDelete={() => {}}
          />
        </div>
      )}

      {menu.state &&
        (() => {
          // см. WatchTab: пункты действуют по свежей записи, а не по снимку
          const fresh = ideas.find((x) => x.id === menu.state!.data.id)
          return fresh ? (
            <ContextMenu x={menu.state.x} y={menu.state.y} items={menuItems(fresh)} onClose={menu.close} />
          ) : null
        })()}

      {catMenu.state &&
        (() => {
          // категорию могли переименовать с другого устройства, пока меню открыто
          const name = categories.includes(catMenu.state.data) ? catMenu.state.data : null
          if (!name) return null
          const items: CtxEntry[] = [
            { icon: 'pencil', label: 'Переименовать', onClick: () => setCatForm({ focus: name }) },
            // запасную категорию удалить некуда — её идеи «переехали» бы в неё же
            ...(name === IDEA_CATEGORY_FALLBACK
              ? []
              : ['sep' as const, { icon: 'trash', label: 'Удалить категорию', danger: true, onClick: () => setCatForm({ removing: name }) } satisfies CtxEntry]),
          ]
          return <ContextMenu x={catMenu.state.x} y={catMenu.state.y} items={items} onClose={catMenu.close} />
        })()}

      {catForm && (
        <IdeaCategoriesModal
          categories={catStats}
          focus={catForm.focus}
          removing={catForm.removing}
          onCancel={() => setCatForm(null)}
          onSave={(map) => {
            dispatch(A.remapIdeaCategories(map))
            // фильтр держался за старое название — переводим на новое
            setFilter((f) => (f !== null && map[f] !== undefined ? map[f] : f))
            setCatForm(null)
            toast('Категории обновлены')
          }}
        />
      )}

      {editing && (
        <IdeaModal
          idea={editing.idea}
          ideas={ideas}
          usedCategories={categories}
          onCancel={() => setEditing(null)}
          onCreate={(idea) => {
            dispatch(A.saveIdea(idea))
            setEditing(null)
          }}
        />
      )}

      {toExpense && (
        <ExpenseModal
          draft={null}
          prefill={{ name: toExpense.idea.title.slice(0, MAX_EXPENSE_NAME) }}
          withDate
          docCurrency={state.doc.currency}
          rates={state.doc.rates}
          onCancel={() => setToExpense(null)}
          onSave={(d) => {
            dispatch(A.saveOneTime({ id: A.newExpenseId(), name: d.name, amount: d.amount, currency: d.currency, date: d.date }))
            setToExpense(null)
            toast(`Расход «${d.name}» запланирован — он в «Финансах»`)
          }}
        />
      )}
    </main>
  )
}
