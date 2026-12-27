import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ambientWithWeather } from '../../logic/weather'
import type { Ambient as Kind } from '../../logic/season'
import { useDisplay } from '../../themes'
import { SnowPlay } from './SnowPlay'

/**
 * Погода и время года за стеклом приложения.
 *
 * Один слой на WebGL, который умеет снег, дождь, грозу, туман, листопад,
 * лепестки, светлячков и звёздную пыль. Что именно идёт, решают календарь и
 * прогноз (см. logic/season.ts), поэтому зимой в окне снег, а в дождливый
 * день — дождь, даже если на дворе октябрь.
 *
 * Три предосторожности, без которых такая красота быстро надоедает и греет
 * ноутбук: библиотека грузится отдельным куском и только когда слой нужен;
 * отрисовка останавливается, когда вкладка не видна; при «спокойном фоне» в
 * настройках и при системном «уменьшении движения» сцена не запускается
 * вовсе, а на экране остаётся обычный фон темы.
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
}

const LOOKS: Record<Kind, Look> = {
  snow: { count: 170, size: 1.1, fall: 1.7, sway: 1, colors: ['#ffffff', '#dbeafe', '#eef5ff'], opacity: 0.85 },
  rain: { count: 240, size: 1.6, fall: 14, sway: 0.15, colors: ['#9ec5ff', '#cfe3ff'], opacity: 0.45, streak: true },
  storm: { count: 300, size: 1.8, fall: 18, sway: 0.2, colors: ['#a9c7ff', '#e4edff'], opacity: 0.5, streak: true },
  fog: { count: 24, size: 13, fall: 0.12, sway: 1.8, colors: ['#9fb0c6', '#c9d6e6'], opacity: 0.16 },
  leaves: { count: 90, size: 1.6, fall: 2, sway: 2.4, colors: ['#f59e0b', '#ef4444', '#d97706', '#fbbf24'], opacity: 0.8 },
  petals: { count: 110, size: 1.3, fall: 1.2, sway: 2.6, colors: ['#fbcfe8', '#fecdd3', '#ffffff'], opacity: 0.75 },
  fireflies: { count: 70, size: 1.4, fall: -0.45, sway: 1.3, colors: ['#fde68a', '#fbbf24'], opacity: 0.7 },
  stars: { count: 150, size: 1.5, fall: 0.06, sway: 0.4, colors: ['#7cf5c0', '#8ab4ff'], opacity: 0.5 },
}

const BOX = { x: 34, y: 22, z: 14 }

export function Ambient() {
  const host = useRef<HTMLCanvasElement>(null)
  const display = useDisplay()
  const [kind, setKind] = useState<Kind | null>(null)
  const [flash, setFlash] = useState(false)

  // что за окном: календарь знает сразу, прогноз приезжает следом
  useEffect(() => {
    let alive = true
    void ambientWithWeather().then((next) => {
      if (alive) setKind(next)
    })
    return () => {
      alive = false
    }
  }, [])

  // гроза: редкая вспышка поверх сцены
  useEffect(() => {
    if (kind !== 'storm' || display.calm || !display.season) return
    let timer: ReturnType<typeof setTimeout>
    const strike = () => {
      setFlash(true)
      setTimeout(() => setFlash(false), 140)
      timer = setTimeout(strike, 7000 + Math.random() * 9000)
    }
    timer = setTimeout(strike, 4000)
    return () => clearTimeout(timer)
  }, [kind, display.calm, display.season])

  useEffect(() => {
    const canvas = host.current
    if (!canvas || !kind) return
    if (display.calm || !display.season || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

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

      // мягкая капля: круг или вытянутая полоска для дождя
      const tex = document.createElement('canvas')
      tex.width = 32
      tex.height = look.streak ? 128 : 32
      const ctx = tex.getContext('2d')!
      const grd = look.streak
        ? ctx.createLinearGradient(0, 0, 0, 128)
        : ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
      grd.addColorStop(0, look.streak ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,1)')
      grd.addColorStop(look.streak ? 0.6 : 0.35, 'rgba(255,255,255,.75)')
      grd.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = grd
      ctx.fillRect(0, 0, tex.width, tex.height)
      const sprite = new THREE.CanvasTexture(tex)

      const n = look.count
      const positions = new Float32Array(n * 3)
      const colors = new Float32Array(n * 3)
      const phase = new Float32Array(n)
      const speed = new Float32Array(n)
      const c = new THREE.Color()
      for (let i = 0; i < n; i++) {
        positions[i * 3] = (Math.random() - 0.5) * BOX.x * 2
        positions[i * 3 + 1] = (Math.random() - 0.5) * BOX.y * 2
        positions[i * 3 + 2] = (Math.random() - 0.5) * BOX.z * 2
        phase[i] = Math.random() * Math.PI * 2
        speed[i] = 0.6 + Math.random() * 0.9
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

      const size = () => {
        const w = canvas.clientWidth || window.innerWidth
        const h = canvas.clientHeight || window.innerHeight
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      size()
      window.addEventListener('resize', size)

      // курсор слегка ведёт камеру — снег и листья отзываются на движение
      let aimX = 0
      let aimY = 0
      const onMove = (e: PointerEvent) => {
        aimX = (e.clientX / window.innerWidth - 0.5) * 1.8
        aimY = (e.clientY / window.innerHeight - 0.5) * 1.2
      }
      window.addEventListener('pointermove', onMove)

      const pos = geometry.getAttribute('position')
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
        for (let i = 0; i < n; i++) {
          let y = pos.getY(i) - look.fall * speed[i]! * dt
          let x = pos.getX(i) + Math.sin(t * speed[i]! + phase[i]!) * look.sway * dt
          if (y < -BOX.y) {
            y = BOX.y
            x = (Math.random() - 0.5) * BOX.x * 2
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
  }, [kind, display.calm, display.season])

  if (!kind || display.calm || !display.season) return null
  return (
    <>
      {/* Холст стоит рядом с фоном темы и сразу после него: тот же z-index 0,
          но позже в разметке — значит, поверх фона и под слоем содержимого
          (z-index 1 в App). Отрицательный z-index уводил снег под непрозрачный
          фон темы, и его не было видно вовсе. */}
      <canvas ref={host} aria-hidden="true" style={layer} />
      {flash && <div aria-hidden="true" style={lightning} />}
      {kind === 'snow' && <SnowPlay />}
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
