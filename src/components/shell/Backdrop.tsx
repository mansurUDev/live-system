import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'

/**
 * Живой фон на WebGL: облако светящихся точек, которое медленно плывёт и
 * слегка тянется за курсором.
 *
 * Три предосторожности, без которых такой фон быстро надоедает и греет ноутбук:
 * библиотека грузится отдельным куском и только когда фон реально нужен;
 * отрисовка останавливается, когда вкладка не видна; при «спокойном фоне» в
 * настройках и при системном «уменьшении движения» сцена не запускается вовсе,
 * а на экране остаётся обычный фон темы.
 */
export function Backdrop({ count = 150 }: { count?: number }) {
  const host = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = host.current
    if (!canvas) return
    const calm = document.documentElement.hasAttribute('data-calm')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm || still) return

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

      // акцент темы — чтобы фон менялся вместе с оформлением
      const css = getComputedStyle(document.documentElement)
      const accent = new THREE.Color(css.getPropertyValue('--accent').trim() || '#7cf5c0')
      const second = new THREE.Color(css.getPropertyValue('--info').trim() || '#8ab4ff')

      // мягкая круглая точка: градиент в текстуре вместо квадратного пикселя
      const dot = document.createElement('canvas')
      dot.width = dot.height = 64
      const ctx = dot.getContext('2d')!
      const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      grd.addColorStop(0, 'rgba(255,255,255,1)')
      grd.addColorStop(0.35, 'rgba(255,255,255,.5)')
      grd.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = grd
      ctx.fillRect(0, 0, 64, 64)
      const sprite = new THREE.CanvasTexture(dot)

      const positions = new Float32Array(count * 3)
      const colors = new Float32Array(count * 3)
      const drift = new Float32Array(count)
      const mix = new THREE.Color()
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 60
        positions[i * 3 + 1] = (Math.random() - 0.5) * 38
        positions[i * 3 + 2] = (Math.random() - 0.5) * 30
        drift[i] = 0.3 + Math.random() * 1.2
        mix.copy(accent).lerp(second, Math.random())
        colors[i * 3] = mix.r
        colors[i * 3 + 1] = mix.g
        colors[i * 3 + 2] = mix.b
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const material = new THREE.PointsMaterial({
        size: 1.5,
        map: sprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
      const cloud = new THREE.Points(geometry, material)
      scene.add(cloud)

      const size = () => {
        const w = canvas.clientWidth || window.innerWidth
        const h = canvas.clientHeight || window.innerHeight
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      size()
      window.addEventListener('resize', size)

      // курсор двигает камеру, а не точки: так параллакс даётся даром
      let aimX = 0
      let aimY = 0
      const onMove = (e: PointerEvent) => {
        aimX = (e.clientX / window.innerWidth - 0.5) * 2.4
        aimY = (e.clientY / window.innerHeight - 0.5) * 1.6
      }
      window.addEventListener('pointermove', onMove)

      const start = performance.now()
      const tick = () => {
        frame = requestAnimationFrame(tick)
        // вкладка скрыта — рисовать некому
        if (document.hidden) return
        const t = (performance.now() - start) / 1000
        const pos = geometry.getAttribute('position')
        for (let i = 0; i < count; i++) {
          pos.setY(i, pos.getY(i) + Math.sin(t * 0.3 + i) * 0.0016 * drift[i]!)
        }
        pos.needsUpdate = true
        cloud.rotation.y = t * 0.016
        cloud.rotation.x = Math.sin(t * 0.08) * 0.08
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
  }, [count])

  // Холст остаётся внутри экрана, но с отрицательным z-index: так он
  // оказывается позади всего содержимого слоя приложения и при этом поверх
  // фона темы. Портал в body не годится — слой приложения обрезан по
  // горизонтали (overflow-x: clip) и красится целиком, из-за чего холст из
  // body ложился поверх всего экрана.
  return <canvas ref={host} aria-hidden="true" style={layer} />
}

const layer: CSSProperties = {
  position: 'fixed',
  zIndex: -1,
  inset: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  opacity: 0.85,
}
