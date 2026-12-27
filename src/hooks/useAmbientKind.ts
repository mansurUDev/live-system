import { useEffect, useState } from 'react'
import type { Ambient } from '../logic/season'
import { ambientWithWeather } from '../logic/weather'

/** Что за окном прямо сейчас; null — прогноз ещё не приехал */
export function useAmbientKind(): Ambient | null {
  const [kind, setKind] = useState<Ambient | null>(null)
  useEffect(() => {
    let alive = true
    void ambientWithWeather().then((next) => {
      if (alive) setKind(next)
    })
    return () => {
      alive = false
    }
  }, [])
  return kind
}

/** Система просит меньше движения — тогда сцену не запускаем вовсе */
export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
