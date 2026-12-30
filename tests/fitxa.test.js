import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

// ⚖️ Es mira el codi, no la pantalla: per a un botó que no hi ha de ser, no cal un navegador simulat.
const fitxa = readFileSync(new URL('../src/pantalles/Fitxa.jsx', import.meta.url), 'utf8')

test('FR-003 · la fitxa treu fotos, però no en pot eliminar cap', () => {
  expect(fitxa).toContain("Treu d'aquí")
  expect(fitxa).not.toMatch(/eliminaFotos|eliminaTriades/)
})
