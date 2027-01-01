import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { amaga, eliminaFotos } from '../../src/api'
import { supabase } from '../../src/supabase'
import { creaFoto, creaJo, entra, queEnQueda, RES, SENCERA } from './entorn'

let foto

beforeEach(async () => {
  const nou = await creaJo()
  await entra(nou)
  foto = await creaFoto(nou.jo)
})

// Es mira si el fitxer hi és: Storage no sempre dona error quan no té permís per esborrar
test('FR-007 · el fitxer d\'una foto no es pot esborrar directament', async () => {
  await supabase.storage.from('mitjans').remove([foto.ruta])
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('FR-007 · ni la seva miniatura', async () => {
  await supabase.storage.from('mitjans').remove([foto.miniatura])
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('eliminar una foto que no ha sortit mai també n\'esborra els dos fitxers', async () => {
  await eliminaFotos([foto])
  expect(await queEnQueda(foto)).toEqual(RES)
})

// ─── 003 · Eliminar per sempre ─────────────────────────────────────────────

afterEach(() => vi.restoreAllMocks())

/** Fa que el magatzem no esborri res la propera vegada, amb aquesta resposta. */
function magatzemFalla(resposta) {
  const bucket = supabase.storage.from('mitjans')
  vi.spyOn(Object.getPrototypeOf(bucket), 'remove').mockResolvedValueOnce(resposta)
}

test('003 FR-006 · la imatge d\'una foto amagada tampoc es pot esborrar directament', async () => {
  await amaga([foto.id])
  await supabase.storage.from('mitjans').remove([foto.ruta, foto.miniatura])
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('003 FR-009 · si el magatzem dona error, es diu, i el segon intent ho acaba', async () => {
  await amaga([foto.id])
  magatzemFalla({ data: null, error: new Error('sense connexió') })
  await expect(eliminaFotos([foto])).rejects.toThrow('sense connexió')
  expect(await queEnQueda(foto)).toEqual({ node: false, fila: false, gran: true, petita: true })
  await eliminaFotos([foto])
  expect(await queEnQueda(foto)).toEqual(RES)
})

test('003 FR-009 · si el magatzem diu que sí però la imatge encara hi és, també es diu', async () => {
  await amaga([foto.id])
  magatzemFalla({ data: [], error: null })
  await expect(eliminaFotos([foto])).rejects.toThrow('encara existeix')
})

test('003 FR-009 · tornar a eliminar una foto que ja no hi és no falla', async () => {
  await amaga([foto.id])
  await eliminaFotos([foto])
  await eliminaFotos([foto])
  expect(await queEnQueda(foto)).toEqual(RES)
})
