import { COUNTED_BLOCKS } from '../../logic/study'
import type { IconName } from '../../nav'
import { C, tint } from '../../theme'

export type BlockKey = 'grammar' | 'speak' | 'input'

export const BLOCKS: { key: BlockKey; icon: IconName; title: string; time: string; text: string }[] = [
  { key: 'grammar', icon: 'book', title: 'Мёрфи', time: '30 мин', text: 'Один юнит письменно, ошибки выписать и переделать через неделю' },
  { key: 'speak', icon: 'mic', title: 'Вслух', time: '30 мин', text: 'Бебрис или то же правило проговорить — до автоматизма' },
  { key: 'input', icon: 'headphones', title: 'Живой английский', time: '60 мин', text: 'Документация, видео, подкаст; новые слова в Anki' },
]


/** Цвет клетки по числу закрытых блоков */
export function cellColor(score: number): string {
  if (score >= 3) return C.accentBright
  if (score >= COUNTED_BLOCKS) return C.accent
  if (score === 1) return tint(C.accent, 0.35)
  return C.surface3
}

