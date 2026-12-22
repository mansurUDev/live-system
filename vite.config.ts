/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // без этого импорт стилей в тестах подменяется пустой строкой — см. layers.test.ts
    css: true,
  },
})
