import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'include-license',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'LICENSE', source: readFileSync(new URL('./LICENSE', import.meta.url)) })
    },
  }],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      // Two entry pages: the hidden devtools page and the panel UI
      input: {
        devtools: resolve(import.meta.dirname, 'devtools.html'),
        panel: resolve(import.meta.dirname, 'panel.html'),
      },
    },
  },
})