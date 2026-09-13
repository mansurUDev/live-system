import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { useIsMobile } from '../../hooks/useIsMobile'
import { LIBRARY_TABS } from '../../nav'
import { useData } from '../../state/DataProvider'
import { fs, C, screenTitle, tabBtn } from '../../theme'
import type { Tab } from '../../types'
import { BooksTab } from '../books/BooksTab'
import { IdeasTab } from '../ideas/IdeasTab'
import { WatchTab } from '../watch/WatchTab'
import { LibraryTab } from './LibraryTab'

const SECRET_MS = 650

interface Props {
  tab: Tab
  focus: string | null
  onGo: (tab: Tab) => void
}

/**
 * Библиотека: книги, учёба, «Смотреть» и идеи — прежние экраны под одной
 * шапкой. «Смотреть» спрятано по умолчанию; потайной вход — долгое нажатие
 * на заголовок.
 */
export function LibraryScreen({ tab, focus, onGo }: Props) {
  const { state } = useData()
  const isMobile = useIsMobile()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const items = LIBRARY_TABS.filter((t) => t.key !== 'watch' || !state.doc.hideWatch || tab === 'watch')

  const pressStart = () => {
    timer.current = setTimeout(() => {
      navigator.vibrate?.(12)
      onGo('watch')
    }, SECRET_MS)
  }
  const pressEnd = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  const counts: Record<string, number> = {
    books: state.doc.lib.books.length,
    lib: state.doc.lib.courses.length + state.doc.lib.videos.length,
    watch: state.doc.lib.shows.length,
    ideas: state.doc.ideas.length,
  }

  return (
    <div>
      <div style={{ maxWidth: 'calc(1100px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '14px 12px 0' : '26px 24px 0' }}>
        <h1
          className="rise sz-title"
          style={{ ...screenTitle(isMobile), userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as CSSProperties}
          onPointerDown={pressStart}
          onPointerUp={pressEnd}
          onPointerLeave={pressEnd}
          onContextMenu={(e) => e.preventDefault()}
        >
          Библиотека
        </h1>
        <nav className="no-scrollbar rise" style={{ ...strip, '--i': 1 } as CSSProperties} aria-label="Полки">
          {items.map((t) => (
            <button key={t.key} className="h-press" style={tabBtn(tab === t.key)} onClick={() => onGo(t.key)}>
              {t.label}
              <span style={{ marginLeft: 6, fontSize: fs(12), color: tab === t.key ? C.accent : C.dim }}>{counts[t.key]}</span>
            </button>
          ))}
        </nav>
      </div>
      <div key={tab} className="screen-in">
        {tab === 'books' && <BooksTab focus={focus} />}
        {tab === 'lib' && <LibraryTab />}
        {tab === 'watch' && <WatchTab />}
        {tab === 'ideas' && <IdeasTab />}
      </div>
    </div>
  )
}

const strip: CSSProperties = {
  display: 'flex',
  gap: 6,
  overflowX: 'auto',
  padding: '14px 0 16px',
}
