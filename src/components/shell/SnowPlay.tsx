import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { useIsMobile } from '../../hooks/useIsMobile'

/**
 * Сугроб внизу экрана, из которого лепятся снеговики.
 *
 * Снежок не появляется готовым: его катают. Прижал к снегу и повёл — он
 * растёт и оставляет за собой расчищенную дорожку, как настоящий. Отпустил —
 * падает; попал на другой шар — встал сверху. Уже на двух шарах рождается
 * снеговик: угольные глаза и морковка, которые следят за курсором, и
 * веточка-рука, которая машет. Третий шар добавляет шарф, четвёртый —
 * роняет всю конструкцию. Снеговика можно взять за нижний шар и унести.
 * Снеговики запоминаются, так что назавтра они на месте.
 *
 * Всё рисуется на одном холсте: отдельные элементы на каждый шар стоили бы
 * дороже, а главное — снег должен сминаться под шарами, и считать это
 * удобнее в одном месте.
 */

const KEY = 'sz-snowmen'
/** Ширина столбика сугроба: мельче — дороже, крупнее — видно ступеньки */
const STEP = 6
const MAX_DRIFT = 54
const MIN_R = 8
const MAX_R = 26
const GRAVITY = 1400
/** Быстрый удар шар не переживает — разлетается снежной пылью */
const BURST_SPEED = 470
const SCARF = '#d97757'
const HAND = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2736%27 height=%2736%27%3E%3Cpath d=%27M11 31V15a3 3 0 0 1 6 0V8a3 3 0 0 1 6 0v9l3-3a3 3 0 0 1 4 4l-5 8v5z%27 fill=%27%23fff%27 stroke=%27%239fb3cc%27 stroke-width=%271.6%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") 18 18, grab'

interface Ball {
  r: number
}

interface Snowman {
  /** доля ширины экрана: при смене размера окна снеговик остаётся на месте */
  fx: number
  balls: Ball[]
  /** когда появился: первые секунды машет рукой */
  born?: number
}

interface Loose {
  x: number
  y: number
  vx: number
  vy: number
  r: number
}

interface Fleck {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

function load(): Snowman[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    if (!Array.isArray(raw)) return []
    return raw
      .filter((s): s is Snowman => !!s && Array.isArray((s as Snowman).balls))
      .map((s) => ({
        fx: Math.min(1, Math.max(0, Number(s.fx) || 0.5)),
        balls: s.balls.slice(0, 3).map((b) => ({ r: Math.min(MAX_R, Math.max(MIN_R, Number(b.r) || MIN_R)) })),
      }))
      .filter((s) => s.balls.length > 0)
      .slice(0, 12)
  } catch {
    return []
  }
}

export function SnowPlay() {
  const ref = useRef<HTMLCanvasElement>(null)
  const isMobile = useIsMobile()

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let cols = 0
    let drift = new Float32Array(0)
    const men: Snowman[] = load()
    const loose: Loose[] = []
    const flecks: Fleck[] = []
    /** шар под рукой: катится, пока нажато */
    let roll: { x: number; y: number; r: number } | null = null
    /** снеговик, которого несут целиком */
    let carry: { man: Snowman; x: number; y: number } | null = null
    let pointer = { x: -999, y: -999 }
    let speed = { x: 0, y: 0 }
    let moved = performance.now()
    let cursor = ''
    let frame = 0
    let clock = 0

    const save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(men.map((m) => ({ fx: m.fx, balls: m.balls }))))
      } catch {
        /* без хранилища снеговики живут до перезагрузки */
      }
    }

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const next = Math.max(2, Math.ceil(w / STEP) + 1)
      const old = drift
      drift = new Float32Array(next)
      for (let i = 0; i < next; i++) {
        // при смене ширины сугроб не обнуляем, а растягиваем; при первом
        // заходе снег уже лежит — пустой пол выглядел бы так, будто зима
        // ещё не начиналась, а накопится он только через полминуты
        drift[i] = old.length
          ? old[Math.floor((i / next) * old.length)]!
          : 15 + Math.sin(i / 7) * 5 + Math.random() * 4
      }
      cols = next
    }
    size()
    window.addEventListener('resize', size)

    const col = (x: number) => Math.max(0, Math.min(cols - 1, Math.round(x / STEP)))
    /** Поверхность снега: по ней катится шар и на неё падают остальные */
    const groundY = (x: number): number => h - (drift[col(x)] ?? 0)

    /** Высота снеговика от земли до макушки */
    const manHeight = (m: Snowman): number =>
      m.balls.reduce((sum, b, i) => sum + b.r * (i === 0 ? 2 : 1.22), 0)

    const burst = (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 60 + Math.random() * 220
        flecks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + Math.random() * 0.4 })
      }
      if (flecks.length > 260) flecks.splice(0, flecks.length - 260)
    }

    /** Роняем снеговика: шары разлетаются и ложатся заново */
    const topple = (m: Snowman) => {
      const x = m.fx * w
      let y = groundY(x)
      for (const [i, b] of m.balls.entries()) {
        y -= b.r
        loose.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -120 - i * 60, r: b.r })
        y -= b.r * 0.22
      }
      men.splice(men.indexOf(m), 1)
      burst(x, groundY(x) - 10, 18)
      save()
    }

    /** Снеговик, на который ляжет шар, упавший в точке x */
    const stackFor = (x: number, r: number): Snowman | null => {
      let best: Snowman | null = null
      let dist = 44
      for (const m of men) {
        const d = Math.abs(m.fx * w - x)
        if (d < dist) {
          best = m
          dist = d
        }
      }
      if (!best) return null
      // верхний шар всегда меньше нижнего, иначе снеговик развалится
      const top = best.balls[best.balls.length - 1]!
      return r <= top.r * 0.95 ? best : null
    }

    const settle = (b: Loose) => {
      const host = stackFor(b.x, b.r)
      if (!host) {
        men.push({ fx: b.x / w, balls: [{ r: b.r }], born: clock })
      } else if (host.balls.length >= 3) {
        // четвёртый шар — уже перебор: вся горка валится
        host.balls.push({ r: b.r })
        topple(host)
        return
      } else {
        host.balls.push({ r: b.r })
        if (host.balls.length === 2) host.born = clock
      }
      if (men.length > 12) men.shift()
      save()
    }

    /** Снеговик, за нижний шар которого взялись в этой точке */
    const manAt = (x: number, y: number): Snowman | null =>
      men.find((m) => {
        const mx = m.fx * w
        const base = m.balls[0]!
        return Math.hypot(mx - x, groundY(mx) - base.r - y) < base.r + 4
      }) ?? null

    /**
     * Нажатие ловится на окне, а не на холсте: на телефоне курсора нет, и
     * включать холсту приём нажатий по наведению не выйдет. Зато здесь видно,
     * во что человек целился: если под пальцем кнопка или ссылка, снег не
     * трогаем — нажать на кнопку важнее, чем слепить снежок.
     */
    const onDown = (e: PointerEvent) => {
      // цель события — не обязательно элемент (у событий на окне это само
      // окно), поэтому проверяем, прежде чем звать closest
      const el = e.target
      if (el instanceof Element && el.closest('button, a, input, textarea, select, [role="button"]')) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || x > w || y < 0 || y > rect.height) return
      const grab = () => {
        // иначе протяжка по снегу выделяет текст страницы. Только для мыши:
        // на телефоне тот же жест — прокрутка, и отнимать её нельзя
        if (e.pointerType === 'mouse') {
          e.preventDefault()
          document.body.style.userSelect = 'none'
        }
      }
      const man = manAt(x, y)
      if (man) {
        grab()
        men.splice(men.indexOf(man), 1)
        carry = { man, x, y }
        return
      }
      // лепить можно только из снега: в воздухе хвататься не за что
      if (y < groundY(x) - 26) return
      grab()
      roll = { x, y: groundY(x) - MIN_R, r: MIN_R }
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      // скорость броска — по настоящему времени между событиями, с потолком:
      // одиночный рывок мыши иначе даёт тысячи пикселей в секунду
      const now = performance.now()
      const gap = Math.max(8, now - moved)
      moved = now
      const cap = (v: number) => Math.max(-900, Math.min(900, (v / gap) * 1000))
      speed = { x: cap(x - pointer.x), y: cap(y - pointer.y) }
      pointer = { x, y }
      if (roll) roll = { ...roll, x, y }
      if (carry) carry = { ...carry, x, y }
    }

    const onUp = () => {
      if (roll) {
        // бросок: чем резче отпустил, тем дальше летит
        loose.push({ x: roll.x, y: roll.y, vx: speed.x * 0.5, vy: speed.y * 0.5, r: roll.r })
        roll = null
      }
      if (carry) {
        carry.man.fx = Math.min(1, Math.max(0, carry.x / w))
        men.push(carry.man)
        carry = null
        save()
      }
      document.body.style.userSelect = ''
    }

    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    const ballPath = (x: number, y: number, r: number) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, '#d7e3f3')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    /** Снеговик целиком; x/baseY — где стоят ноги */
    const drawMan = (m: Snowman, x: number, baseY: number) => {
      let y = baseY
      const at: number[] = []
      for (const b of m.balls) {
        y -= b.r
        ballPath(x, y, b.r)
        at.push(y)
        y -= b.r * 0.22
      }
      if (m.balls.length < 2) return
      const head = m.balls[m.balls.length - 1]!
      const hy = at[at.length - 1]!
      const body = m.balls[m.balls.length - 2]!
      const by = at[at.length - 2]!

      // взгляд: глаза и нос плавно поворачиваются за курсором
      const dx = pointer.x - x
      const dy = pointer.y - hy
      const len = Math.hypot(dx, dy) || 1
      const pull = Math.min(1, len / 200)
      const gx = (dx / len) * pull
      const gy = (dy / len) * pull

      ctx.fillStyle = '#20242c'
      ctx.beginPath()
      ctx.arc(x - head.r * 0.33 + gx * head.r * 0.14, hy - head.r * 0.15 + gy * head.r * 0.14, head.r * 0.12, 0, Math.PI * 2)
      ctx.arc(x + head.r * 0.33 + gx * head.r * 0.14, hy - head.r * 0.15 + gy * head.r * 0.14, head.r * 0.12, 0, Math.PI * 2)
      ctx.fill()

      // морковка смотрит туда же; в профиль она короче — это и даёт объём
      const nx = x + gx * head.r * 0.3
      const ny = hy + head.r * 0.18 + gy * head.r * 0.2
      const nose = head.r * (0.6 + 0.6 * Math.abs(gx))
      ctx.fillStyle = '#f97316'
      ctx.beginPath()
      ctx.moveTo(nx, ny - head.r * 0.13)
      ctx.lineTo(nx + gx * nose, ny + gy * nose * 0.6)
      ctx.lineTo(nx, ny + head.r * 0.13)
      ctx.closePath()
      ctx.fill()

      // веточка-рука: машет первые секунды и когда курсор рядом
      const greet = clock - (m.born ?? -99) < 2.4 || Math.hypot(dx, pointer.y - by) < 130
      const wave = greet ? -0.9 + Math.sin(clock * 9) * 0.6 : -0.15
      const ax = x + body.r * 0.9
      const arm = body.r * 1.5
      ctx.strokeStyle = '#8b5e3c'
      ctx.lineWidth = Math.max(1.6, body.r * 0.1)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(ax, by)
      const ex = ax + Math.cos(wave) * arm
      const ey = by + Math.sin(wave) * arm
      ctx.lineTo(ex, ey)
      ctx.moveTo(ex, ey)
      ctx.lineTo(ex + arm * 0.22, ey - arm * 0.2)
      ctx.moveTo(ex, ey)
      ctx.lineTo(ex + arm * 0.25, ey + arm * 0.1)
      ctx.stroke()

      // шарф — награда за третий шар
      if (m.balls.length < 3) return
      const neck = hy + head.r * 0.92
      ctx.strokeStyle = SCARF
      ctx.lineWidth = Math.max(2.5, head.r * 0.26)
      ctx.beginPath()
      ctx.moveTo(x - head.r * 0.95, neck)
      ctx.lineTo(x + head.r * 0.95, neck - head.r * 0.06)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + head.r * 0.72, neck)
      ctx.lineTo(x + head.r * 0.95 + Math.sin(clock * 2) * 3, neck + head.r * 1.1)
      ctx.stroke()
    }

    let last = performance.now()
    const tick = () => {
      frame = requestAnimationFrame(tick)
      if (document.hidden) {
        last = performance.now()
        return
      }
      const now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      clock += dt

      // снег подсыпает сам: пара случайных столбиков за кадр, потом сглаживаем,
      // чтобы вместо частокола получились мягкие наносы
      // пара горстей за кадр: раскопанная ямка заметает за полминуты
      for (let k = 0; k < 4; k++) {
        const i = Math.floor(Math.random() * cols)
        if (drift[i]! < MAX_DRIFT) drift[i] = drift[i]! + dt * 60
      }
      for (let i = 1; i < cols - 1; i++) {
        drift[i] = drift[i]! * 0.86 + (drift[i - 1]! + drift[i + 1]!) * 0.07
      }

      // шар под рукой катится по снегу: собирает его под собой и растёт.
      // Поднял выше сугроба — просто несёшь, он больше не растёт
      if (roll) {
        const surface = groundY(roll.x) - roll.r
        if (roll.y > surface - 6) {
          roll.y = surface
          let taken = 0
          const span = Math.ceil(roll.r / STEP)
          const i0 = col(roll.x)
          for (let i = i0 - span; i <= i0 + span; i++) {
            if (i < 0 || i >= cols) continue
            const cut = Math.min(drift[i]!, 90 * dt)
            drift[i] = drift[i]! - cut
            taken += cut
          }
          roll.r = Math.min(MAX_R, roll.r + taken * 0.055)
        }
      }

      // отпущенные шары летят и ложатся
      for (let i = loose.length - 1; i >= 0; i--) {
        const b = loose[i]!
        b.vy += GRAVITY * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (b.x < b.r || b.x > w - b.r) {
          b.x = Math.min(w - b.r, Math.max(b.r, b.x))
          b.vx *= -0.5
        }
        const rest = groundY(b.x) - b.r
        if (b.y >= rest) {
          loose.splice(i, 1)
          if (Math.hypot(b.vx, b.vy) > BURST_SPEED) burst(b.x, rest, 14 + Math.round(b.r))
          else settle(b)
        }
      }

      for (let i = flecks.length - 1; i >= 0; i--) {
        const f = flecks[i]!
        f.life -= dt
        if (f.life <= 0) {
          flecks.splice(i, 1)
          continue
        }
        f.vy += GRAVITY * 0.35 * dt
        f.x += f.vx * dt
        f.y += f.vy * dt
      }

      ctx.clearRect(0, 0, w, h)

      // сугроб одной мягкой линией
      ctx.beginPath()
      ctx.moveTo(0, h)
      ctx.lineTo(0, h - drift[0]!)
      for (let i = 1; i < cols; i++) {
        const x = i * STEP
        ctx.quadraticCurveTo(x - STEP / 2, h - drift[i - 1]!, x, h - drift[i]!)
      }
      ctx.lineTo(w, h)
      ctx.closePath()
      const g = ctx.createLinearGradient(0, h - MAX_DRIFT, 0, h)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, '#cfdcee')
      ctx.fillStyle = g
      ctx.fill()

      for (const m of men) drawMan(m, m.fx * w, groundY(m.fx * w))
      if (carry) drawMan(carry.man, carry.x, carry.y + manHeight(carry.man) * 0.5)
      for (const b of loose) ballPath(b.x, b.y, b.r)
      if (roll) ballPath(roll.x, roll.y, roll.r)

      ctx.fillStyle = 'rgba(255,255,255,.85)'
      for (const f of flecks) ctx.fillRect(f.x, f.y, 2, 2)

      // курсор трогаем только на переходе: это общий стиль страницы, писать
      // его на каждое движение мыши незачем
      const over = pointer.y > groundY(pointer.x) - 30 && pointer.y < h && pointer.x > 0 && pointer.x < w
      const want = over || roll || carry || manAt(pointer.x, pointer.y) ? HAND : ''
      if (want !== cursor) {
        cursor = want
        document.body.style.cursor = want
      }
    }
    tick()

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', size)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      save()
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        ...layer,
        bottom: isMobile ? 'calc(env(safe-area-inset-bottom) + 62px + var(--nav-inset, 0px))' : 0,
      }}
    />
  )
}

const layer: CSSProperties = {
  position: 'fixed',
  left: 0,
  right: 0,
  height: 190,
  width: '100%',
  // поднят над содержимым, но нажатий не ловит: их слушает окно
  zIndex: 2,
  pointerEvents: 'none',
}
