import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: funciona igual a GitHub Pages (/<repo>/) que en local
export default defineConfig({
  plugins: [react()],
  base: './',
})
