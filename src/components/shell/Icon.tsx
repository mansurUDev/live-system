import type { CSSProperties } from 'react'
import {
  AppWindow,
  Archive,
  ArrowDown,
  ArrowUpRight,
  Blocks,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  ChartPie,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Copy,
  Database,
  Download,
  Flag,
  Flame,
  Globe,
  GripVertical,
  Headphones,
  History,
  Hourglass,
  House,
  Languages,
  LayoutGrid,
  LibraryBig,
  LoaderCircle,
  Lightbulb,
  Mic,
  Palette,
  Pencil,
  Plus,
  Repeat,
  RotateCw,
  Route,
  Server,
  Share,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  StarOff,
  Timer,
  Trash2,
  TriangleAlert,
  Undo2,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { IconName } from '../../nav'

/**
 * Иконки интерфейса — набор Lucide (ISC): один штрих и сетка 24 на весь
 * интерфейс. Контуры собираются в бандл, так что офлайн они на месте.
 * Логотипы технологий рисует BrandIcon; эмодзи и символы клавиатуры вместо
 * иконок не используются.
 */
const ICONS: Record<IconName, LucideIcon> = {
  home: House,
  path: Route,
  english: Languages,
  library: LibraryBig,
  tools: LayoutGrid,
  wheel: ChartPie,
  clock: Clock,
  habit: CalendarCheck,
  money: Wallet,
  chart: ChartColumn,
  archive: Archive,
  back: ChevronLeft,
  settings: SlidersHorizontal,
  check: Check,
  plus: Plus,
  chevron: ChevronRight,
  'chevron-down': ChevronDown,
  x: X,
  trash: Trash2,
  pencil: Pencil,
  star: Star,
  'star-off': StarOff,
  copy: Copy,
  undo: Undo2,
  external: ArrowUpRight,
  grip: GripVertical,
  stop: Square,
  late: History,
  share: Share,
  refresh: RotateCw,
  'arrow-down': ArrowDown,
  download: Download,
  spinner: LoaderCircle,
  flame: Flame,
  cloud: Cloud,
  alert: TriangleAlert,
  timer: Timer,
  book: BookOpen,
  mic: Mic,
  headphones: Headphones,
  lightbulb: Lightbulb,
  calendar: CalendarDays,
  palette: Palette,
  blocks: Blocks,
  globe: Globe,
  database: Database,
  server: Server,
  layout: AppWindow,
  sparkles: Sparkles,
  repeat: Repeat,
  hourglass: Hourglass,
  flag: Flag,
}

interface Props {
  name: IconName
  size?: number
  stroke?: number
  /** залить фигуру цветом штриха: закреплённая звезда, «стоп» */
  filled?: boolean
  /** расти вместе с текстом (--fs) — для иконок внутри строк и кнопок с текстом */
  fluid?: boolean
  style?: CSSProperties
}

export function Icon({ name, size = 22, stroke = 1.8, filled = false, fluid = false, style }: Props) {
  const Glyph = ICONS[name]
  const box = fluid ? `calc(${size}px * var(--fs, 1))` : size
  return (
    <Glyph
      size={size}
      strokeWidth={stroke}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
      focusable="false"
      style={{ flex: 'none', verticalAlign: '-0.14em', width: box, height: box, ...style }}
    />
  )
}
