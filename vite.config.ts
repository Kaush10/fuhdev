import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: (file) => file.endsWith('.mp3') || undefined },
})
