import { useEffect } from 'react'

let locks = 0
let saved: { overflow: string; paddingRight: string } | null = null

/**
 * Пока открыто окно поверх страницы, сама страница не прокручивается.
 *
 * Счётчик общий на все окна: модалка поверх модалки не должна вернуть
 * прокрутку, закрывшись первой. Ширина пропавшей полосы прокрутки
 * компенсируется отступом — иначе страница под окном прыгала бы вбок.
 */
export function useScrollLock(): void {
  useEffect(() => {
    const root = document.documentElement
    if (locks === 0) {
      const gap = window.innerWidth - root.clientWidth
      saved = { overflow: root.style.overflow, paddingRight: root.style.paddingRight }
      root.style.overflow = 'hidden'
      if (gap > 0) root.style.paddingRight = gap + 'px'
    }
    locks += 1
    return () => {
      locks -= 1
      if (locks === 0 && saved) {
        root.style.overflow = saved.overflow
        root.style.paddingRight = saved.paddingRight
        saved = null
      }
    }
  }, [])
}
