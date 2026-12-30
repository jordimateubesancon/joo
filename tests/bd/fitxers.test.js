import { beforeEach, expect, test } from 'vitest'
import { eliminaFotos } from '../../src/api'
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
  await eliminaFotos([foto.id])
  expect(await queEnQueda(foto)).toEqual(RES)
})
