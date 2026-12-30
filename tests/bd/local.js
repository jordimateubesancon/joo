import { execFileSync } from 'node:child_process'

/** Atura-ho tot si l'adreça no és d'aquest ordinador: els tests no poden tocar mai el projecte real. */
export function exigeixLocal(adreca) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(adreca).hostname)) {
    throw new Error(`Els tests només poden anar contra Supabase local, i això no ho és: ${adreca}`)
  }
  return adreca
}

/** L'adreça i les claus de Supabase local, tal com les diu la CLI. No llegeix cap .env. */
export function supabaseLocal() {
  let sortida
  try {
    sortida = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    throw new Error('Supabase local no està engegat. Engega\'l amb: npx supabase start')
  }
  const valors = Object.fromEntries([...sortida.matchAll(/^(\w+)="?([^"\n]*)"?$/gm)].map(([, clau, valor]) => [clau, valor]))
  if (!valors.API_URL || !valors.PUBLISHABLE_KEY || !valors.SECRET_KEY) {
    throw new Error('Supabase local no està engegat del tot. Prova: npx supabase stop && npx supabase start')
  }
  return { url: exigeixLocal(valors.API_URL), clau: valors.PUBLISHABLE_KEY, secreta: valors.SECRET_KEY }
}
