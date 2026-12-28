import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Ambient as Kind } from '../../logic/season'
import { useAmbientKind, reducedMotion } from '../../hooks/useAmbientKind'
import { useDisplay } from '../../themes'

/**
 * Погода и время года за стеклом приложения.
 *
 * Один слой на WebGL, который умеет снег, дождь, грозу, туман, листопад,
 * лепестки, светлячков и звёздную пыль. Что именно идёт, решают календарь и
 * прогноз (см. logic/season.ts): зимой всегда снег, а в октябрьский дождь —
 * дождь.
 *
 * Частицы не просто падают по синусоиде. У каждой своя скорость, и на неё
 * действуют две силы: общий ветер, который гуляет сам по себе и время от
 * времени налетает порывом, и завихрение за курсором — снег разлетается
 * из-под мыши и закручивается следом. Без этого снегопад читается как
 * заставка, а не как погода.
 *
 * Две предосторожности, без которых такая красота греет ноутбук: библиотека
 * грузится отдельным куском и только когда слой нужен, а отрисовка
 * останавливается, когда вкладка не видна. При системном «уменьшении
 * движения» сцена не запускается вовсе.
 */

interface Look {
  count: number
  size: number
  /** сколько единиц сцены частица пролетает вниз за секунду; минус — вверх */
  fall: number
  /** размах покачивания в стороны */
  sway: number
  colors: string[]
  opacity: number
  /** вытянутая капля вместо круглой точки */
  streak?: boolean
  /** шестилучевая снежинка вместо мягкой точки */
  crystal?: boolean
  /** насколько сильно ветер носит частицы */
  windy?: number
  /** насколько сильно курсор расталкивает и закручивает */
  swirl?: number
}

const LOOKS: Record<Kind, Look> = {
  snow: {
    // снег мелкий и негустой: в записи, на которую равняемся, это редкие
    // крупинки, а не метель из крупных кристаллов поверх текста
    count: 260,
    size: 0.85,
    fall: 1.8,
    sway: 1.1,
    colors: ['#fffdf8', '#f4efe4', '#ffffff'],
    opacity: 0.75,
    crystal: true,
    windy: 2.6,
    swirl: 10,
  },
  rain: { count: 260, size: 1.6, fall: 14, sway: 0.15, colors: ['#9ec5ff', '#cfe3ff'], opacity: 0.45, streak: true, windy: 1.2 },
  storm: { count: 320, size: 1.8, fall: 18, sway: 0.2, colors: ['#a9c7ff', '#e4edff'], opacity: 0.5, streak: true, windy: 3.4 },
  fog: { count: 26, size: 13, fall: 0.12, sway: 1.8, colors: ['#9fb0c6', '#c9d6e6'], opacity: 0.16, windy: 0.8, swirl: 3 },
  leaves: { count: 110, size: 1.6, fall: 2, sway: 2.4, colors: ['#f59e0b', '#ef4444', '#d97706', '#fbbf24'], opacity: 0.8, windy: 3, swirl: 9 },
  petals: { count: 130, size: 1.3, fall: 1.2, sway: 2.6, colors: ['#fbcfe8', '#fecdd3', '#ffffff'], opacity: 0.75, windy: 2.4, swirl: 8 },
  fireflies: { count: 80, size: 1.4, fall: -0.45, sway: 1.3, colors: ['#fde68a', '#fbbf24'], opacity: 0.7, swirl: 5 },
  stars: { count: 170, size: 1.5, fall: 0.06, sway: 0.4, colors: ['#7cf5c0', '#8ab4ff'], opacity: 0.5, swirl: 4 },
}

const BOX = { x: 34, y: 22, z: 18 }
/** Радиус, в котором курсор расталкивает частицы, в единицах сцены */
const SWIRL_R = 7

/** Мягкая капля: круг или вытянутая полоска для дождя */
function dropTexture(streak: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 32
  c.height = streak ? 128 : 32
  const g = c.getContext('2d')!
  const grd = streak ? g.createLinearGradient(0, 0, 0, 128) : g.createRadialGradient(16, 16, 0, 16, 16, 16)
  grd.addColorStop(0, streak ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,1)')
  grd.addColorStop(streak ? 0.6 : 0.35, 'rgba(255,255,255,.75)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, c.width, c.height)
  return c
}

/** Настоящая снежинка: шесть лучей с веточками и мягкая сердцевина */
function flakeTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')!
  g.translate(32, 32)
  // лучи едва намечены: на экране снежинка размером в несколько пикселей,
  // и чёткий кристалл читался бы как нарисованная звёздочка
  g.strokeStyle = 'rgba(255,255,255,.5)'
  g.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -26)
    g.stroke()
    g.lineWidth = 2
    for (const at of [12, 19]) {
      g.beginPath()
      g.moveTo(0, -at)
      g.lineTo(7, -at - 7)
      g.moveTo(0, -at)
      g.lineTo(-7, -at - 7)
      g.stroke()
    }
  }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, 15)
  core.addColorStop(0, 'rgba(255,255,255,1)')
  core.addColorStop(0.45, 'rgba(255,255,255,.7)')
  core.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = core
  g.beginPath()
  g.arc(0, 0, 15, 0, Math.PI * 2)
  g.fill()
  return c
}

export function Ambient() {
  const host = useRef<HTMLCanvasElement>(null)
  const display = useDisplay()
  const kind = useAmbientKind()
  const [flash, setFlash] = useState(false)
  const on = !!kind && display.season

  // гроза: редкая вспышка поверх сцены
  useEffect(() => {
    if (kind !== 'storm' || !display.season) return
    let timer: ReturnType<typeof setTimeout>
    const strike = () => {
      setFlash(true)
      setTimeout(() => setFlash(false), 140)
      timer = setTimeout(strike, 7000 + Math.random() * 9000)
    }
    timer = setTimeout(strike, 4000)
    return () => clearTimeout(timer)
  }, [kind, display.season])

  useEffect(() => {
    const canvas = host.current
    if (!canvas || !kind || !display.season || reducedMotion()) return

    const look = LOOKS[kind]
    let frame = 0
    let stop: (() => void) | null = null
    let dead = false

    void (async () => {
      const THREE = await import('three')
      if (dead) return

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100)
      camera.position.z = 26

      const sprite = new THREE.CanvasTexture(look.crystal ? flakeTexture() : dropTexture(!!look.streak))

      const n = look.count
      const positions = new Float32Array(n * 3)
      const colors = new Float32Array(n * 3)
      const phase = new Float32Array(n)
      const speed = new Float32Array(n)
      const vx = new Float32Array(n)
      const vy = new Float32Array(n)
      const c = new THREE.Color()
      for (let i = 0; i < n; i++) {
        positions[i * 3] = (Math.random() - 0.5) * BOX.x * 2
        positions[i * 3 + 1] = (Math.random() - 0.5) * BOX.y * 2
        positions[i * 3 + 2] = (Math.random() - 0.5) * BOX.z * 2
        phase[i] = Math.random() * Math.PI * 2
        speed[i] = 0.6 + Math.random() * 0.9
        vy[i] = -look.fall * speed[i]!
        c.set(look.colors[i % look.colors.length]!)
        colors[i * 3] = c.r
        colors[i * 3 + 1] = c.g
        colors[i * 3 + 2] = c.b
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const material = new THREE.PointsMaterial({
        size: look.size,
        map: sprite,
        vertexColors: true,
        transparent: true,
        opacity: look.opacity,
        depthWrite: false,
        blending: kind === 'fireflies' || kind === 'stars' ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
      scene.add(new THREE.Points(geometry, material))

      /** Половина видимой сцены на плоскости z = 0 — чтобы перевести курсор */
      let halfH = 1
      let halfW = 1
      const size = () => {
        const w = canvas.clientWidth || window.innerWidth
        const h = canvas.clientHeight || window.innerHeight
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        halfH = camera.position.z * Math.tan(((camera.fov / 2) * Math.PI) / 180)
        halfW = halfH * camera.aspect
      }
      size()
      window.addEventListener('resize', size)

      // курсор ведёт камеру и заодно расталкивает частицы вокруг себя
      let aimX = 0
      let aimY = 0
      let px = 999
      let py = 999
      const onMove = (e: PointerEvent) => {
        const fx = e.clientX / window.innerWidth
        const fy = e.clientY / window.innerHeight
        aimX = (fx - 0.5) * 1.8
        aimY = (fy - 0.5) * 1.2
        px = (fx - 0.5) * halfW * 2
        py = -(fy - 0.5) * halfH * 2
      }
      const onLeave = () => {
        px = 999
        py = 999
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerleave', onLeave)

      const pos = geometry.getAttribute('position')
      const windy = look.windy ?? 0
      const swirl = look.swirl ?? 0
      let wind = 0
      let windTo = 0
      let nextGust = 0
      let last = performance.now()
      const tick = () => {
        frame = requestAnimationFrame(tick)
        if (document.hidden) {
          last = performance.now()
          return
        }
        const now = performance.now()
        // шаг по часам, а не по кадрам: на 120 Гц снег не должен падать вдвое быстрее
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        const t = now / 1000

        // ветер: гуляет сам и раз в несколько секунд налетает порывом
        if (windy && t > nextGust) {
          windTo = (Math.random() * 2 - 1) * windy
          nextGust = t + 3 + Math.random() * 5
        }
        wind += (windTo - wind) * Math.min(1, dt * 0.7)

        for (let i = 0; i < n; i++) {
          let x = pos.getX(i)
          let y = pos.getY(i)

          if (swirl) {
            const dx = x - px
            const dy = y - py
            const d2 = dx * dx + dy * dy
            if (d2 < SWIRL_R * SWIRL_R) {
              // ближе к курсору — сильнее; половина силы уходит в закрутку,
              // половина в расталкивание, иначе частицы просто липнут к мыши
              const f = (1 - d2 / (SWIRL_R * SWIRL_R)) * swirl * dt
              vx[i] = vx[i]! + (-dy * 0.7 + dx * 0.6) * f
              vy[i] = vy[i]! + (dx * 0.7 + dy * 0.6) * f
            }
          }

          // частица всё время возвращается к своему падению и к общему ветру
          vx[i] = vx[i]! + (wind - vx[i]!) * Math.min(1, dt * 1.1)
          vy[i] = vy[i]! + (-look.fall * speed[i]! - vy[i]!) * Math.min(1, dt * 1.4)

          x += (vx[i]! + Math.sin(t * speed[i]! + phase[i]!) * look.sway) * dt
          y += vy[i]! * dt

          if (y < -BOX.y) {
            y = BOX.y
            x = (Math.random() - 0.5) * BOX.x * 2
            vx[i] = wind
          } else if (y > BOX.y) {
            y = -BOX.y
          }
          if (x > BOX.x) x = -BOX.x
          else if (x < -BOX.x) x = BOX.x
          pos.setX(i, x)
          pos.setY(i, y)
        }
        pos.needsUpdate = true
        camera.position.x += (aimX - camera.position.x) * 0.04
        camera.position.y += (-aimY - camera.position.y) * 0.04
        camera.lookAt(0, 0, 0)
        renderer.render(scene, camera)
      }
      tick()

      stop = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('resize', size)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerleave', onLeave)
        geometry.dispose()
        material.dispose()
        sprite.dispose()
        renderer.dispose()
      }
    })()

    return () => {
      dead = true
      if (stop) stop()
      else cancelAnimationFrame(frame)
    }
  }, [kind, display.season])

  if (!on) return null
  return (
    <>
      {/* Холст стоит рядом с фоном темы и сразу после него: тот же z-index 0,
          но позже в разметке — значит, поверх фона и под слоем содержимого
          (z-index 1 в App). Отрицательный z-index уводил снег под непрозрачный
          фон темы, и его не было видно вовсе. */}
      <canvas ref={host} aria-hidden="true" style={layer} />
      {flash && <div aria-hidden="true" style={lightning} />}
    </>
  )
}

const layer: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
}

const lightning: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 0,
  background: 'rgba(200,220,255,.16)',
  pointerEvents: 'none',
}
