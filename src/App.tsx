import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { AuthProvider, useAuth } from './state/AuthProvider'
import { DataProvider, useData } from './state/DataProvider'
import { useToast } from './state/ToastProvider'
import { A } from './state/actions'
import { NowProvider } from './state/NowProvider'
import { ToastProvider } from './state/ToastProvider'
import { useIsMobile } from './hooks/useIsMobile'
import { NAV_H, RAIL_W } from './theme'
import { useBackup } from './hooks/useBackup'
import { useWeeklyCopy } from './hooks/useWeeklyCopy'
import { readTab, writeTab } from './state/storage'
import { guessShowKind, stashShare, takeShareFromUrl, takeStashedShare, type ShareKind, type SharePayload } from './logic/share'
import { hasOldModules } from './logic/reset'
import { localDateKey } from './logic/time'
import { MAX_IDEAS, MAX_SHOWS, MAX_VIDEOS } from './constants'
import { isLibraryTab, isToolTab, primaryOf, readLibrarySub, TAB_LABELS, writeLibrarySub } from './nav'
import { LandingScreen } from './components/LandingScreen'
import { LoginScreen } from './components/LoginScreen'
import { Ambient } from './components/shell/Ambient'
import { PullToRefresh } from './components/PullToRefresh'
import { InstallPrompt } from './components/InstallPrompt'
import { DevicesInfo } from './components/DevicesInfo'
import { Toasts } from './components/Toasts'
import { NavBar } from './components/shell/NavBar'
import { NavRail } from './components/shell/NavRail'
import { ScreenHeader } from './components/shell/ScreenHeader'
import { HomeTab } from './components/home/HomeTab'
import { PathTab } from './components/path/PathTab'
import { EnglishTab } from './components/english/EnglishTab'
import { LibraryScreen } from './components/library/LibraryScreen'
import { ToolsTab } from './components/tools/ToolsTab'
import { LooksTab } from './components/tools/LooksTab'
import { ResetScreen } from './components/reset/ResetScreen'
import { ChangeCodeModal } from './components/modals/ChangeCodeModal'
import { SettingsModal } from './components/modals/SettingsModal'
import { ShareModal } from './components/modals/ShareModal'
import { IdeaModal } from './components/modals/IdeaModal'
import { ShowModal } from './components/modals/ShowModal'
import { VideoModal } from './components/modals/VideoModal'
import { VersionsModal } from './components/modals/VersionsModal'
import { WheelTab } from './components/wheel/WheelTab'
import { TrackerTab } from './components/tracker/TrackerTab'
import { HabitsTab } from './components/habits/HabitsTab'
import { FinanceTab } from './components/finance/FinanceTab'
import { AnalyticsTab } from './components/analytics/AnalyticsTab'
import { ArchiveTab } from './components/archive/ArchiveTab'
import type { Tab } from './types'

/** Старые и составные значения вкладки приводятся к тому, что реально открывается */
function resolveTab(t: Tab): Tab {
  if (t === 'brief') return 'home'
  if (t === 'library') return readLibrarySub()
  return t
}

function Shell({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const { state, dispatch, sync } = useData()
  const { logout } = useAuth()
  const toast = useToast()
  const isMobile = useIsMobile()
  const backup = useBackup()
  // копия раз в неделю: заводится сама, в «Ещё» её только видно
  useWeeklyCopy()
  const [changingCode, setChangingCode] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  // ссылка, пришедшая через «Поделиться»: сперва спрашиваем, куда её положить
  const [share, setShare] = useState<SharePayload | null>(null)
  const [shareTo, setShareTo] = useState<ShareKind | null>(null)

  // Куда именно нажали в сводке: вкладка открывается целиком, и без подсветки
  // человек оказывается перед общим списком, не понимая, зачем его сюда привели.
  const [focus, setFocus] = useState<{ tab: Tab; id: string } | null>(null)

  const go = (t0: Tab, focusId?: string) => {
    const t = resolveTab(t0)
    if (isLibraryTab(t)) writeLibrarySub(t)
    setTab(t)
    setFocus(focusId ? { tab: t, id: focusId } : null)
    if (t !== tab) window.scrollTo({ top: 0, behavior: 'auto' })
  }

  // «Поделиться» могло прийти до входа — ссылка ждала в sessionStorage
  useEffect(() => {
    const pending = takeStashedShare()
    if (pending) setShare(pending)
  }, [])

  const doc = state.doc
  const lib = doc.lib

  const pickShare = (kind: ShareKind) => {
    const full =
      (kind === 'video' && lib.videos.length >= MAX_VIDEOS) ||
      (kind === 'show' && lib.shows.length >= MAX_SHOWS) ||
      (kind === 'idea' && doc.ideas.length >= MAX_IDEAS)
    if (full) {
      toast('Список полон — убери лишнее и попробуй снова')
      setShare(null)
      return
    }
    setShareTo(kind)
  }

  const closeShare = () => {
    setShare(null)
    setShareTo(null)
  }

  // Снимаем отметку, когда вспышка отыграла: иначе повторный переход к той же
  // записи ничего бы не показал — класс уже висит, анимация не перезапустится.
  useEffect(() => {
    if (!focus) return
    const t = setTimeout(() => setFocus(null), 2400)
    return () => clearTimeout(t)
  }, [focus])

  const focusFor = (t: Tab) => (focus && focus.tab === t ? focus.id : null)

  // Первый вход в новую версию: план не начат, а старые модули не пусты —
  // предлагаем начать заново. Пропуск тоже начинает план, и экран больше не
  // всплывает сам; вернуться к нему можно из «Ещё». Если сбрасывать нечего,
  // план начинается молча.
  const hasOld = hasOldModules(doc)
  const notStarted = !doc.study.startedAt
  const autoReset = notStarted && hasOld
  useEffect(() => {
    if (notStarted && !hasOld) dispatch(A.startPlan(localDateKey(Date.now())))
  }, [notStarted, hasOld, dispatch])

  const rootStyle: CSSProperties = {
    position: 'relative',
    minHeight: '100vh',
    overflowX: 'clip',
    // тосты встают над нижней панелью; на трекере отступ публикует его док
    ...(tab !== 'track' ? ({ '--toast-bottom': isMobile ? `calc(${NAV_H + 14}px + var(--nav-inset))` : '22px' } as CSSProperties) : null),
    ...({ '--content-left': isMobile ? '0px' : `calc(${RAIL_W}px + 2 * var(--rail-inset))` } as CSSProperties),
  }

  const wrap: CSSProperties = { maxWidth: 'calc(1100px * var(--fs, 1))', margin: '0 auto', padding: isMobile ? '0 12px' : '0 24px' }

  return (
    <div style={rootStyle}>
      <div className="bg-mist" />
      {/* погода и время года: общий слой, его видно на любом экране */}
      <Ambient />
      {!isMobile && <NavRail tab={tab} sync={sync} onGo={go} />}

      <div style={{ position: 'relative', zIndex: 1, marginLeft: 'var(--content-left)' }}>
        <div key={primaryOf(tab) === 'library' ? 'library' : tab} className="screen-in">
          {tab === 'home' && <HomeTab onGo={go} />}
          {tab === 'path' && <PathTab />}
          {tab === 'english' && <EnglishTab />}
          {isLibraryTab(tab) && <LibraryScreen tab={tab} focus={focusFor('books')} onGo={go} />}
          {tab === 'tools' && (
            <ToolsTab
              sync={sync}
              onGo={go}
              onExport={backup.onExport}
              onImport={backup.onImport}
              onHistory={() => setVersionsOpen(true)}
              onChangeCode={() => setChangingCode(true)}
              onSettings={() => setSettingsOpen(true)}
              onReset={() => setResetOpen(true)}
              onLogout={logout}
            />
          )}
          {isToolTab(tab) && (
            <>
              <div style={wrap}>
                <ScreenHeader title={TAB_LABELS[tab]} onBack={() => go('tools')} />
              </div>
              {tab === 'wheel' && <WheelTab focus={focusFor('wheel')} />}
              {tab === 'track' && <TrackerTab />}
              {tab === 'habits' && <HabitsTab focus={focusFor('habits')} />}
              {tab === 'fin' && <FinanceTab focus={focusFor('fin')} />}
              {tab === 'an' && <AnalyticsTab />}
              {tab === 'arch' && <ArchiveTab />}
              {tab === 'looks' && <LooksTab />}
            </>
          )}
        </div>

        {/* место под нижнюю панель, чтобы она не накрывала последний блок */}
        {isMobile && <div style={{ height: `calc(${NAV_H + 18}px + env(safe-area-inset-bottom) + var(--nav-inset))` }} />}
      </div>

      {isMobile && <NavBar tab={tab} onGo={go} />}

      {(resetOpen || autoReset) && <ResetScreen onClose={() => setResetOpen(false)} />}
      {changingCode && <ChangeCodeModal onClose={() => setChangingCode(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {versionsOpen && <VersionsModal onClose={() => setVersionsOpen(false)} />}
      {share && !shareTo && <ShareModal share={share} onPick={pickShare} onCancel={closeShare} />}

      {share && shareTo === 'video' && (
        <VideoModal
          video={null}
          prefillUrl={share.url}
          usedColors={[...lib.books, ...lib.courses, ...lib.videos, ...lib.shows].map((x) => x.color)}
          onCancel={closeShare}
          onCreate={(v) => {
            dispatch(A.saveVideo(v))
            closeShare()
            toast('Сохранено в «Учёбе», очередь видео')
          }}
        />
      )}

      {share && shareTo === 'show' && (
        <ShowModal
          shows={lib.shows}
          usedColors={[...lib.books, ...lib.courses, ...lib.videos, ...lib.shows].map((x) => x.color)}
          prefill={{ title: share.title, link: share.url, kind: guessShowKind(share.url) }}
          onCancel={closeShare}
          onSave={(sh) => {
            dispatch(A.saveShow(sh))
            closeShare()
            toast('Сохранено в «Смотреть»')
          }}
        />
      )}

      {share && shareTo === 'idea' && (
        <IdeaModal
          idea={null}
          ideas={doc.ideas}
          prefillLink={share.url}
          usedCategories={[...new Set(doc.ideas.map((i) => i.category))]}
          onCancel={closeShare}
          onCreate={(idea) => {
            dispatch(A.saveIdea(idea))
            closeShare()
            toast('Сохранено в «Идеях»')
          }}
        />
      )}

      {backup.elements}
      <Toasts />
    </div>
  )
}

function Authed() {
  const { code } = useAuth()
  const [tab, setTab] = useState<Tab>(() => resolveTab(readTab()))
  const [showLanding, setShowLanding] = useState(true)

  const changeTab = (t: Tab) => {
    writeTab(t)
    setTab(t)
  }

  useEffect(() => {
    if (!code) setShowLanding(true)
  }, [code])

  if (!code) {
    return showLanding ? <LandingScreen onEnter={() => setShowLanding(false)} /> : <LoginScreen />
  }

  return (
    // ключ по коду: смена пользователя поднимает данные заново, а не мешает их
    <DataProvider key={code}>
      <NowProvider trackerOpen={tab === 'track'}>
        <Shell tab={tab} setTab={changeTab} />
      </NowProvider>
    </DataProvider>
  )
}

export default function App() {
  // до входа и до всякого рендера: параметры «Поделиться» уезжают в память
  // сессии, а адрес чистится — иначе перезагрузка предложит ту же ссылку снова
  useEffect(() => {
    const incoming = takeShareFromUrl(window.location)
    if (!incoming) return
    stashShare(incoming)
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  return (
    <ToastProvider>
      <AuthProvider>
        <Authed />
        <PullToRefresh />
        <InstallPrompt />
        <DevicesInfo />
      </AuthProvider>
    </ToastProvider>
  )
}
