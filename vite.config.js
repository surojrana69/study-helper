import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' lets the built site open from any folder (e.g. dist/ on a USB stick)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
