import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// base: path GitHub Pages (https://iqram31.github.io/headlamp-avanza-interaktif/)
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/headlamp-avanza-interaktif/' : '/',
  plugins: [react()],
}))
