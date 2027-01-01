import { beforeEach, expect, test } from 'vitest'
import { carregaElements, carregaFitxa, desaElement, posaPosicio } from '../../src/api'
import { admin, be, creaElement, creaFoto, creaJo, entra, posaA } from './entorn'

const aqui = { lat: 42.1, lon: 2.5 }
const alla = { lat: -33.4, lon: -70.6 }
let jo, lloc

const atributs = async () => be(await admin.from('nodes').select('atributs').eq('id', lloc).single()).atributs

beforeEach(async () => {
  const nou = await creaJo()
  jo = nou.jo
  await entra(nou)
  lloc = await creaElement(jo, 'El mas')
  await desaElement(lloc, { nom: 'El mas', tipus: 'lloc', atributs: { com_lanomena: 'la casa', quan: '1970' } })
})

test('FR-009 · es posa i es corregeix: només en queda l\'última', async () => {
  await posaPosicio(lloc, aqui)
  expect((await atributs()).posicio).toEqual(aqui)
  await posaPosicio(lloc, alla)
  expect((await atributs()).posicio).toEqual(alla)
  expect((await carregaElements(jo)).find((e) => e.id === lloc).atributs.posicio).toEqual(alla)
})

test('FR-012 · treure-la no canvia res més del lloc', async () => {
  const [foto, moment] = await Promise.all([creaFoto(jo), creaElement(jo, 'La nevada')])
  await posaA(jo, foto, lloc)
  be(await admin.from('vincles').insert({ jo, origen: moment, desti: lloc, tipus: 'on' }))
  const nota = be(await admin.from('notes').insert({ jo, text: 'Hi feia fred' }).select('id').single()).id
  be(await admin.from('notes_sobre').insert({ nota, node: lloc }))

  await posaPosicio(lloc, aqui)
  await posaPosicio(lloc, null)

  expect(await atributs()).toEqual({ com_lanomena: 'la casa', quan: '1970' })
  const fitxa = await carregaFitxa(lloc)
  expect(fitxa.nom).toBe('El mas')
  expect(fitxa.fotos.map((f) => f.id)).toEqual([foto.id])
  expect(fitxa.connectats.map((c) => c.id)).toEqual([moment])
  expect(be(await admin.from('notes_sobre').select('nota').eq('node', lloc))).toEqual([{ nota }])
})

test('FR-013 · posar-la no perd el que s\'ha desat mentrestant', async () => {
  await desaElement(lloc, { nom: 'El mas', tipus: 'lloc', atributs: { com_lanomena: 'la masia' } })
  await posaPosicio(lloc, aqui)
  expect(await atributs()).toEqual({ com_lanomena: 'la masia', posicio: aqui })
})

test('una posició no vàlida no es desa', async () => {
  await posaPosicio(lloc, aqui)
  await expect(posaPosicio(lloc, { lat: 200, lon: 0 })).rejects.toThrow()
  expect((await atributs()).posicio).toEqual(aqui)
})

test('FR-010 i FR-011 · de les fotos visibles se\'n sap on es van fer, i mirar-ho no desa res', async () => {
  const [visible, amagada] = await Promise.all([creaFoto(jo), creaFoto(jo)])
  for (const f of [visible, amagada]) {
    await posaA(jo, f, lloc)
    be(await admin.from('fitxers').update(aqui).eq('ruta', f.ruta))
  }
  be(await admin.from('nodes').update({ amagat: true }).eq('id', amagada.id))
  const { fotos } = await carregaFitxa(lloc)
  expect(fotos.map(({ id, lat, lon }) => ({ id, lat, lon }))).toEqual([{ id: visible.id, ...aqui }])
  expect(await atributs()).not.toHaveProperty('posicio')
})
