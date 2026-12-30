import { beforeEach, expect, test } from 'vitest'
import { eliminaElement, treuFotos } from '../../src/api'
import { supabase } from '../../src/supabase'
import { creaElement, creaFoto, creaJo, entra, posaA, queEnQueda, SENCERA, vinclesDe } from './entorn'

let jo, element, nova, foto
const demana = (...fotos) => supabase.rpc('elimina_fotos', { ids: fotos.map((f) => f.id) })

beforeEach(async () => {
  const nou = await creaJo()
  jo = nou.jo
  await entra(nou)
  ;[element, nova, foto] = await Promise.all([creaElement(jo), creaFoto(jo), creaFoto(jo)])
  await posaA(jo, foto, element)
})

test('FR-007 · una foto que no ha sortit mai s\'elimina, i en retorna les rutes', async () => {
  const { data, error } = await demana(nova)
  expect(error).toBeNull()
  expect(data.sort()).toEqual([nova.ruta, nova.miniatura].sort())
  expect(await queEnQueda(nova)).toMatchObject({ node: false, fila: false })
})

test('FR-007 · una foto que surt en un element no s\'elimina', async () => {
  expect((await demana(foto)).error).not.toBeNull()
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('FR-007 · una foto treta d\'un element no s\'elimina, i en queda constància', async () => {
  await treuFotos(element, [foto.id])
  expect((await demana(foto)).error).not.toBeNull()
  expect(await queEnQueda(foto)).toEqual(SENCERA)
  expect(await vinclesDe(foto)).toEqual([{ desti: element, amagat: true }])
})

test('FR-007 · tampoc si l\'element on sortia s\'ha eliminat', async () => {
  await eliminaElement(element)
  expect((await demana(foto)).error).not.toBeNull()
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('FR-007 · si una de les fotos ha sortit, no se n\'elimina cap', async () => {
  await treuFotos(element, [foto.id])
  expect((await demana(nova, foto)).error).not.toBeNull()
  expect(await queEnQueda(nova)).toEqual(SENCERA)
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('FR-007 · les fotos d\'un altre joO no es poden eliminar', async () => {
  const altre = await creaJo()
  const seva = await creaFoto(altre.jo)
  expect((await demana(seva)).error).not.toBeNull()
  expect(await queEnQueda(seva)).toEqual(SENCERA)
})
