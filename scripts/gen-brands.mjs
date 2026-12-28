/**
 * Собирает src/brands.ts — логотипы технологий для роадмапа.
 *
 * Контуры берутся из simple-icons (CC0, simpleicons.org): в бандл попадают
 * только нужные логотипы, а не все три с половиной тысячи. Добавить логотип:
 * допиши slug в SLUGS и запусти `node scripts/gen-brands.mjs`.
 */
import { writeFileSync } from 'node:fs'
import * as icons from 'simple-icons'

const SLUGS = [
  'html5', 'css', 'javascript', 'typescript', 'git', 'github',
  'nodedotjs', 'axios', 'express', 'zod', 'jsonwebtokens', 'vercel',
  'postgresql', 'prisma', 'supabase', 'redis',
  'docker', 'githubactions', 'vitest', 'testinglibrary', 'sentry', 'eslint',
  'react', 'nextdotjs', 'reactquery', 'reacthookform', 'lighthouse', 'pwa',
  'claude', 'modelcontextprotocol', 'leetcode', 'go', 'graphql', 'kubernetes',
  'threedotjs', 'webgl', 'xstate', 'itchdotio',
]

const bySlug = new Map(
  Object.values(icons)
    .filter((i) => i && typeof i === 'object' && 'slug' in i)
    .map((i) => [i.slug, i]),
)

/** Относительная яркость по WCAG: по ней решается, чем рисовать логотип на тёмной и светлой теме */
function luminance(hex) {
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const rows = SLUGS.map((slug) => {
  const i = bySlug.get(slug)
  if (!i) throw new Error('нет такого логотипа в simple-icons: ' + slug)
  return `  ${slug}: { title: ${JSON.stringify(i.title)}, hex: '#${i.hex}', lum: ${luminance(i.hex).toFixed(3)}, path: ${JSON.stringify(i.path)} },`
})

const out = `/**
 * Логотипы технологий — контуры simple-icons (CC0, simpleicons.org).
 * Файл собирается командой \`node scripts/gen-brands.mjs\`, руками не правится.
 */

export interface Brand {
  title: string
  hex: string
  /** относительная яркость фирменного цвета, 0–1 */
  lum: number
  path: string
}

export const BRANDS = {
${rows.join('\n')}
} satisfies Record<string, Brand>

export type BrandId = keyof typeof BRANDS
`

writeFileSync(new URL('../src/brands.ts', import.meta.url), out)
console.log(`src/brands.ts: ${SLUGS.length} логотипов`)
