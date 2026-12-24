import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Sidik jari model 3D: ditempel di alamat berkas supaya peramban tidak memakai versi lama dari cache. */
function assetStamp(): string {
  const dir = new URL('./public/models/', import.meta.url)
  const h = createHash('sha1')
  if (existsSync(dir)) for (const f of readdirSync(dir).sort()) h.update(readFileSync(new URL(f, dir)))
  return h.digest('hex').slice(0, 8)
}

// https://vite.dev/config/
// base: path GitHub Pages (https://iqram31.github.io/headlamp-avanza-interaktif/)
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/headlamp-avanza-interaktif/' : '/',
  plugins: [react()],
  build: { target: 'chrome68', cssTarget: 'chrome68', chunkSizeWarningLimit: 700 }, // peramban TV tahun 2020-an masih memakai Chromium lama
  define: { __ASET__: JSON.stringify(assetStamp()) },
}))
