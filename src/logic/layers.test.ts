import { describe, expect, it } from 'vitest'
// текст файла стилей как строка: тест проверяет само правило, а не его действие в браузере
import css from '../global.css?raw'

/** Объявление animation у правила с этим селектором */
function animationOf(selector: string): string {
  const rule = new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(css)
  const decl = /animation:\s*([^;]+);/.exec(rule?.[1] ?? '')
  return decl?.[1] ?? ''
}

describe('слои поверх страницы', () => {
  // Экран и карточки появляются анимацией с transform. Режимы both и forwards
  // оставляют transform на элементе навсегда, а он делает элемент точкой отсчёта
  // для position: fixed: модалки, док трекера и перетаскиваемая карточка
  // привязываются к прокручиваемому экрану вместо окна и уезжают при прокрутке.
  it.each(['.rise', '.screen-in'])('анимация %s не оставляет transform после конца', (selector) => {
    const animation = animationOf(selector)
    expect(animation).not.toBe('')
    expect(animation).toMatch(/\bbackwards$/)
    expect(animation).not.toMatch(/\b(both|forwards)\b/)
  })
})
