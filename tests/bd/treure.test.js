import { beforeEach, expect, test } from 'vitest'
import { afegeixAElement, carregaFitxa, carregaFotos, treuFotos } from '../../src/api'
import { creaElement, creaFoto, creaJo, entra, posaA, queEnQueda, SENCERA, vinclesDe } from './entorn'

let jo, element, altre, foto
const fotosDe = async (id) => (await carregaFitxa(id)).fotos.map((f) => f.id)
const aFotos = async (f) => (await carregaFotos(jo)).find((x) => x.id === f.id)

beforeEach(async () => {
  const nou = await creaJo()
  jo = nou.jo
  await entra(nou)
  ;[element, altre, foto] = await Promise.all([creaElement(jo, 'Un'), creaElement(jo, 'Altre'), creaFoto(jo)])
  await posaA(jo, foto, element)
})

test('FR-001 · treure una foto només la treu d\'aquell element', async () => {
  await posaA(jo, foto, altre)
  await treuFotos(element, [foto.id])
  expect(await fotosDe(element)).toEqual([])
  expect(await fotosDe(altre)).toEqual([foto.id])
})

test('FR-002 · una foto treta es queda a «Fotos», sense element', async () => {
  await treuFotos(element, [foto.id])
  expect((await aFotos(foto)).elements).toEqual([])
  expect(await queEnQueda(foto)).toEqual(SENCERA)
})

test('FR-004 · una foto treta es pot tornar a afegir, i surt una sola vegada', async () => {
  await treuFotos(element, [foto.id])
  await afegeixAElement(jo, [foto.id], element)
  await afegeixAElement(jo, [foto.id], element)
  expect(await fotosDe(element)).toEqual([foto.id])
})

test('FR-005 · queda constància que la foto hi ha sortit', async () => {
  await treuFotos(element, [foto.id])
  expect(await vinclesDe(foto)).toEqual([{ desti: element, amagat: true }])
})

test('FR-005 · «Fotos» sap quines fotos han sortit mai en un element', async () => {
  const nova = await creaFoto(jo)
  await treuFotos(element, [foto.id])
  expect((await aFotos(foto)).haSortit).toBe(true)
  expect((await aFotos(nova)).haSortit).toBe(false)
})

test('en treure la principal, ho passa a ser la següent', async () => {
  const segona = await creaFoto(jo)
  await posaA(jo, segona, element, 1)
  await treuFotos(element, [foto.id])
  expect(await fotosDe(element)).toEqual([segona.id])
})
