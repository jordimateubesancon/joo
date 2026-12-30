import { defineConfig } from 'vitest/config'
import { supabaseLocal } from './tests/bd/local'

// Tests contra Supabase local (npm run test:bd). Vitest llegiria les VITE_* de .env, que apunten al
// projecte real: per això envDir va a una carpeta sense .env i les variables es posen aquí.
const { url, clau, secreta } = supabaseLocal()

export default defineConfig({
  envDir: './tests/bd',
  test: {
    include: ['tests/bd/**/*.test.js'],
    env: { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: clau, SECRETA_LOCAL: secreta },
    fileParallelism: false, // una sola base
  },
})
