import { useEffect, useRef, useState } from 'react'

/**
 * Число, которое «досчитывается» до значения: от прежнего к новому за
 * `duration` мс с замедлением к концу. Первое значение тоже считается от нуля —
 * так прогресс на экране оживает при открытии. Уважает prefers-reduced-motion:
 * там значение ставится сразу.
 */
export function useCountUp(value: number, duration = 700): number {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  const raf = useRef(0)

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      from.current = value
      setShown(value)
      return
    }
    const start = performance.now()
    const begin = from.current
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - k, 3)
      const v = begin + (value - begin) * eased
      setShown(Number.isInteger(value) && Number.isInteger(begin) ? Math.round(v) : Math.round(v * 10) / 10)
      if (k < 1) raf.current = requestAnimationFrame(tick)
      else from.current = value
    }
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [value, duration])

  return shown
}
