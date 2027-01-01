import { beforeEach, expect, test } from 'vitest'
import { amaga, carregaFitxa, carregaFotos, eliminaElement, eliminaFotos, mostra, treuFotos } from '../../src/api'
import { supabase } from '../../src/supabase'
import { admin, be, creaElement, creaFoto, creaJo, entra, posaA, queEnQueda, RES, SENCERA, vinclesDe } from './entorn'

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

// ─── 003 · Eliminar per sempre ─────────────────────────────────────────────

test('003 FR-004 · una foto amagada d\'un element s\'elimina del tot, amb el rastre d\'on sortia', async () => {
  await amaga([foto.id])
  await eliminaFotos([foto])
  expect(await queEnQueda(foto)).toEqual(RES)
  expect(await vinclesDe(foto)).toEqual([])
  expect((await carregaFotos(jo)).map((f) => f.id)).toEqual([nova.id])
})

test('003 FR-004 · se\'n poden eliminar unes quantes, i la resta d\'amagades es queden', async () => {
  const altra = await creaFoto(jo)
  await amaga([foto.id, nova.id, altra.id])
  await eliminaFotos([foto, nova])
  expect(await queEnQueda(foto)).toEqual(RES)
  expect(await queEnQueda(nova)).toEqual(RES)
  expect(await queEnQueda(altra)).toEqual(SENCERA)
})

test('003 FR-007 · l\'element, les notes, els pendents, les connexions i les altres fotos no canvien', async () => {
  const lloc = await creaElement(jo, 'Un lloc')
  await posaA(jo, nova, element, 1)
  be(await admin.from('vincles').insert({ jo, origen: element, desti: lloc, tipus: 'relacionat' }))
  const nota = be(await admin.from('notes').insert({ jo, text: 'Una nota' }).select('id').single())
  be(await admin.from('notes_sobre').insert({ nota: nota.id, node: element }))
  be(await admin.from('pendents').insert({ jo, node: element, text: 'Un pendent' }))
  const tot = async () => ({
    nodes: be(await admin.from('nodes').select().eq('jo', jo).neq('id', foto.id).order('id')),
    vincles: be(await admin.from('vincles').select().eq('jo', jo).neq('origen', foto.id).order('id')),
    notes: be(await admin.from('notes').select().eq('jo', jo)),
    sobre: be(await admin.from('notes_sobre').select().eq('nota', nota.id)),
    pendents: be(await admin.from('pendents').select().eq('jo', jo)),
  })
  await amaga([foto.id])
  const abans = await tot()
  expect(abans.notes.length + abans.sobre.length + abans.pendents.length).toBe(3)
  await eliminaFotos([foto])
  expect(await tot()).toEqual(abans)
  expect((await carregaFitxa(element)).fotos.map((f) => f.id)).toEqual([nova.id])
  expect(await queEnQueda(nova)).toEqual(SENCERA)
})

test('003 FR-005 · si se\'n barreja una de visible que ha sortit, no se n\'elimina cap', async () => {
  const amagada = await creaFoto(jo)
  await posaA(jo, amagada, element, 1)
  await amaga([amagada.id])
  await expect(eliminaFotos([amagada, foto])).rejects.toMatchObject({ code: 'P0001' })
  expect(await queEnQueda(amagada)).toEqual(SENCERA)
  expect(await queEnQueda(foto)).toEqual(SENCERA)
  expect(await vinclesDe(amagada)).toHaveLength(1)
})

test('003 FR-005 · una amagada i una que no ha sortit mai es poden eliminar juntes', async () => {
  await amaga([foto.id])
  await eliminaFotos([foto, nova])
  expect([await queEnQueda(foto), await queEnQueda(nova)]).toEqual([RES, RES])
})

test('003 FR-005 · si algú l\'ha tornat a mostrar abans, es conserva', async () => {
  await amaga([foto.id])
  await mostra([foto.id])
  await expect(eliminaFotos([foto])).rejects.toMatchObject({ code: 'P0001' })
  expect(await queEnQueda(foto)).toEqual(SENCERA)
  expect((await carregaFitxa(element)).fotos.map((f) => f.id)).toEqual([foto.id])
})

test('003 FR-008 · les fotos amagades d\'un altre joO no es poden eliminar', async () => {
  await amaga([foto.id])
  await entra(await creaJo())
  await expect(eliminaFotos([foto])).rejects.toMatchObject({ code: 'P0001' })
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})
