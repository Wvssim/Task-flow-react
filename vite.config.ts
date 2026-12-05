import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://wvssim.github.io/Task-flow-react/ when built in demo
  // mode for GitHub Pages; defaults to root for local dev/preview.
  base: process.env.VITE_DEMO === 'true' ? '/Task-flow-react/' : '/',
  plugins: [react()],
})
