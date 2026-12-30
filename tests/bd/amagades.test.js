import { beforeEach, expect, test } from 'vitest'
import { amaga, carregaFitxa, carregaFotos, eliminaElement, mostra, treuFotos } from '../../src/api'
import { perFiltre } from '../../src/fotos'
import { admin, be, creaElement, creaFoto, creaJo, entra, posaA } from './entorn'

let jo, element, foto, segona
const ids = (fotos) => fotos.map((f) => f.id)
const fotosDe = async (id) => ids((await carregaFitxa(id)).fotos)
const grups = async () => perFiltre(await carregaFotos(jo))

beforeEach(async () => {
  const nou = await creaJo()
  jo = nou.jo
  await entra(nou)
  element = await creaElement(jo, 'La casa')
  foto = await creaFoto(jo)
  segona = await creaFoto(jo) // la més nova
  await posaA(jo, foto, element, 0)
  await posaA(jo, segona, element, 1)
})

test('002 FR-002, FR-003 · una foto amagada només surt a «Amagades»', async () => {
  await amaga([foto.id])
  const { sense, totes, amagades } = await grups()
  expect(ids(amagades)).toEqual([foto.id])
  expect(amagades[0].urlMin).toBeTruthy()
  expect(ids(totes)).toEqual([segona.id])
  expect(sense).toEqual([])
  expect(await fotosDe(element)).toEqual([segona.id])
})

test('002 FR-002 · les amagades, les més noves primer', async () => {
  await amaga([foto.id, segona.id])
  expect(ids((await grups()).amagades)).toEqual([segona.id, foto.id])
})

test('002 FR-008 · cada amagada diu en quins elements tornarà a sortir', async () => {
  await amaga([foto.id])
  expect((await grups()).amagades[0].elements).toMatchObject([{ id: element, nom: 'La casa' }])
})

test('002 FR-006 · en tornar-la a mostrar, torna al seu element i al mateix lloc', async () => {
  await amaga([foto.id])
  await mostra([foto.id])
  expect((await grups()).amagades).toEqual([])
  expect(await fotosDe(element)).toEqual([foto.id, segona.id])
})

test('002 FR-005 · se\'n poden tornar a mostrar unes quantes, i la resta continuen amagades', async () => {
  const tercera = await creaFoto(jo)
  await amaga([foto.id, segona.id, tercera.id])
  await mostra([foto.id, tercera.id])
  expect(ids((await grups()).amagades)).toEqual([segona.id])
})

test('002 FR-006 · no torna a un element d\'on ja s\'havia tret', async () => {
  await treuFotos(element, [foto.id])
  await amaga([foto.id])
  expect((await grups()).amagades[0].elements).toEqual([])
  await mostra([foto.id])
  expect(await fotosDe(element)).toEqual([segona.id])
  expect(ids((await grups()).sense)).toEqual([foto.id])
})

test('002 FR-006 · si l\'element s\'ha eliminat, torna només a «Fotos»', async () => {
  await amaga([foto.id])
  await eliminaElement(element)
  await mostra([foto.id])
  expect((await grups()).totes.find((f) => f.id === foto.id).elements).toEqual([])
})

test('tornar-la a mostrar dues vegades no falla', async () => {
  await amaga([foto.id])
  await mostra([foto.id])
  await mostra([foto.id])
  expect(await fotosDe(element)).toEqual([foto.id, segona.id])
})

test('les fotos amagades d\'un altre joO no es poden tornar a mostrar', async () => {
  await amaga([foto.id])
  await entra(await creaJo())
  await mostra([foto.id])
  const node = be(await admin.from('nodes').select('amagat').eq('id', foto.id).single())
  expect(node.amagat).toBe(true)
})
