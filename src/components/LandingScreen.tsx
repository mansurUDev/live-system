import type { CSSProperties } from 'react'
import { askDevices } from '../devices'
import { useCountUp } from '../hooks/useCountUp'
import { useIsMobile } from '../hooks/useIsMobile'
import { ROADMAP, ROADMAP_TOPICS } from '../roadmap'
import { fs, barFill, barTrack, btnAccent, C, card, DISPLAY, MONO, tint } from '../theme'
import { askInstallHelp } from './InstallPrompt'
import type { IconName } from '../nav'
import { Icon } from './shell/Icon'

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'path', title: 'Путь', text: 'Роадмап до фуллстека: темы по фазам, у каждой — критерий «что значит знать»' },
  { icon: 'english', title: 'English', text: 'Три блока в день, серия, календарь занятий и замеры уровня до B2' },
  { icon: 'library', title: 'Библиотека', text: 'Книги, курсы, видео и «Смотреть» — с позицией, где остановился' },
  { icon: 'lightbulb', title: 'Идеи', text: 'Заметки, фото, ссылки и чек-лист воплощения — в одном месте' },
  { icon: 'calendar', title: 'Важные даты', text: 'Обязательные траты, долги, дни рождения и напоминания раз в N дней' },
  { icon: 'tools', title: 'Ещё', text: 'Трекер времени, привычки, финансы и аналитика — под рукой, но не на виду' },
]

/** Демонстрация на приветствии: прогресс по фазам «заполняется» сам */
const DEMO = [0.9, 0.62, 0.35, 0.12]

export function LandingScreen({ onEnter }: { onEnter: () => void }) {
  const isMobile = useIsMobile()
  const topics = useCountUp(ROADMAP_TOPICS.length, 1400)

  return (
    <div style={screen}>
      <div className="bg-mist" />
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1080, margin: '0 auto', padding: isMobile ? '28px 16px 40px' : '64px 28px 64px' }}>
        <div className="rise" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={mark}>С</span>
          <span style={{ fontFamily: MONO, fontSize: fs(12), color: C.muted }}>система жизни</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.1fr .9fr', gap: isMobile ? 28 : 48, alignItems: 'center', marginTop: isMobile ? 26 : 46 }}>
          <div>
            <h1
              className="rise"
              style={{ '--i': 1, fontFamily: DISPLAY, fontWeight: 700, fontSize: fs(isMobile ? 34 : 56), lineHeight: 1.04, letterSpacing: '-.03em', margin: 0, color: C.textBright } as CSSProperties}
            >
              Один экран
              <br />
              <span style={{ color: C.accent }}>для роста.</span>
            </h1>
            <p className="rise" style={{ '--i': 2, fontSize: fs(isMobile ? 15.5 : 18), color: C.textSoft, lineHeight: 1.55, margin: '18px 0 0', maxWidth: '46ch' } as CSSProperties}>
              Путь до фуллстека, английский каждый день, книги и курсы, идеи и важные даты. Без лишнего — только то,
              что двигает вперёд.
            </p>
            <div className="rise" style={{ '--i': 3, display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 26 } as CSSProperties}>
              <button className="h-accent h-press" style={{ ...btnAccent, padding: '13px 30px', fontSize: fs(15.5) }} onClick={onEnter}>
                Войти
              </button>
              <button className="h-ghost h-press" onClick={askInstallHelp} style={ghost}>
                Установить на телефон
              </button>
            </div>
          </div>

          {/* ── превью пути ── */}
          <div className="rise" style={{ '--i': 4, ...card({ padding: isMobile ? 16 : 22 }), animation: 'rise .6s cubic-bezier(.2,.8,.3,1) both, heroBreathe 7s ease-in-out 1s infinite' } as CSSProperties}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: fs(34), color: C.textBright }}>{topics}</span>
              <span style={{ fontFamily: MONO, fontSize: fs(12.5), color: C.muted }}>тем в {ROADMAP.length} фазах</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
              {ROADMAP.slice(0, 4).map((p, i) => (
                <div key={p.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: fs(14) }}>
                    <span style={{ color: C.accent, display: 'grid' }}>
                      <Icon name={p.icon} size={17} fluid />
                    </span>
                    <span style={{ fontWeight: 600, color: C.text }}>{p.title}</span>
                    <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: fs(11.5), color: C.muted }}>{p.when}</span>
                  </div>
                  <div style={{ ...barTrack, marginTop: 7 }}>
                    <div style={{ ...barFill(DEMO[i]!), animation: `growBar 1.4s ${0.3 + i * 0.15}s cubic-bezier(.3,.8,.35,1) both` }} />
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 16 }}>
              {[3, 2, 3, 1, 2, 3, 0].map((s, i) => (
                <span
                  key={i}
                  className="pop"
                  style={{
                    flex: 1,
                    aspectRatio: '1',
                    borderRadius: 7,
                    background: s >= 3 ? C.accentBright : s === 2 ? C.accent : s === 1 ? tint(C.accent, 0.35) : C.surface3,
                    animationDelay: `${0.8 + i * 0.07}s`,
                    animationFillMode: 'both',
                  }}
                />
              ))}
            </div>
            <div style={{ fontSize: fs(12), color: C.muted, marginTop: 8 }}>неделя английского: три блока в день</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 12, marginTop: isMobile ? 34 : 64 }}>
          {FEATURES.map((f, i) => (
            <div key={f.title} className="rise h-lift" style={{ '--i': 5 + i, ...card({ padding: '18px 18px' }) } as CSSProperties}>
              <div style={{ color: C.accent, display: 'flex' }}>
                <Icon name={f.icon} size={26} fluid />
              </div>
              <div style={{ fontWeight: 700, fontSize: fs(16), color: C.textBright, marginTop: 10 }}>{f.title}</div>
              <div style={{ fontSize: fs(13.5), color: C.muted, marginTop: 5, lineHeight: 1.5 }}>{f.text}</div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', marginTop: isMobile ? 34 : 56 }}>
          <div style={{ fontSize: fs(13), color: C.muted, lineHeight: 1.6, maxWidth: '52ch', margin: '0 auto' }}>
            Заходишь по личному коду — просто слово или число, которое запоминаешь сам. Он не для защиты, а чтобы
            данные разных людей на одном устройстве не смешивались.
          </div>
          <button className="h-accent h-press" style={{ ...btnAccent, marginTop: 18, padding: '12px 30px', fontSize: fs(15) }} onClick={onEnter}>
            Войти
          </button>
          <div>
            <button onClick={askDevices} style={link}>
              Устройства разработки
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const screen: CSSProperties = {
  position: 'fixed',
  inset: 0,
  overflowY: 'auto',
  zIndex: 100,
  background: C.bg,
  paddingTop: 'env(safe-area-inset-top)',
  paddingBottom: 'env(safe-area-inset-bottom)',
  paddingLeft: 'env(safe-area-inset-left)',
  paddingRight: 'env(safe-area-inset-right)',
  animation: 'fadeSwap .18s ease',
}

const mark: CSSProperties = {
  fontFamily: DISPLAY,
  fontWeight: 700,
  fontSize: fs(16),
  width: 34,
  height: 34,
  borderRadius: 10,
  display: 'grid',
  placeItems: 'center',
  background: C.accent,
  color: C.accentInk,
}

const ghost: CSSProperties = {
  fontFamily: 'inherit',
  fontSize: fs(14.5),
  fontWeight: 500,
  color: C.text,
  background: C.surface2,
  border: `1px solid ${C.line}`,
  borderRadius: 12,
  padding: '12px 20px',
  cursor: 'pointer',
}

const link: CSSProperties = {
  marginTop: 16,
  background: 'none',
  border: 'none',
  padding: 6,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: fs(13),
  color: C.muted,
  textDecoration: 'underline dotted',
}
