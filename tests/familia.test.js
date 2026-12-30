import { expect, test } from 'vitest'
import { dedueix, deduitsDe, deNom, elNom, faltaProgenitor, nomDePila, paraulaFills } from '../src/familia'

const pare = (origen, desti) => ({ origen, desti, tipus: 'rel:pares' })
const parella = (origen, desti) => ({ origen, desti, tipus: 'rel:parella' })
const rols = (id, vincles) => Object.fromEntries(deduitsDe(id, vincles))
const ella = { atributs: { genere: 'ella' } }
const ell = { atributs: { genere: 'ell' } }
const nose = { atributs: {} }

test('FAM-1 · germans amb un sol progenitor en comú', () => {
  const vincles = [pare('rosa', 'anna'), pare('rosa', 'pere'), pare('joan', 'pere')]
  expect(rols('anna', vincles)).toEqual({ pere: 'germa' })
  expect(rols('pere', vincles)).toEqual({ anna: 'germa' })
})

test('FAM-2 · avis i néts, cadascú des del seu costat', () => {
  const vincles = [pare('rosa', 'anna'), pare('anna', 'nil')]
  expect(rols('nil', vincles)).toEqual({ rosa: 'avi' })
  expect(rols('rosa', vincles)).toEqual({ nil: 'net' })
})

test('FAM-3 · ni cosins, ni oncles, ni gendres, ni cunyats', () => {
  // Rosa → Anna i Pere (germans); Anna → Nil; Pere → Ona; Marc, parella de l'Anna
  const vincles = [pare('rosa', 'anna'), pare('rosa', 'pere'), pare('anna', 'nil'), pare('pere', 'ona'), parella('anna', 'marc')]
  expect(rols('nil', vincles)).toEqual({ rosa: 'avi' })
  expect(rols('marc', vincles)).toEqual({})
  expect(rols('pere', vincles)).toEqual({ anna: 'germa' })
})

test('FAM-4 · el que s\'ha dit a mà mana', () => {
  const vincles = [pare('rosa', 'anna'), pare('rosa', 'pere'), { origen: 'pere', desti: 'anna', tipus: 'rel:amics' }]
  expect(dedueix(vincles)).toEqual([])
})

test('FAM-5 · una sola vegada encara que comparteixin pare i mare', () => {
  const vincles = [pare('rosa', 'anna'), pare('joan', 'anna'), pare('rosa', 'pere'), pare('joan', 'pere')]
  expect(dedueix(vincles)).toHaveLength(1)
})

test('FAM-6 · en treure un pare, desapareix el que se\'n deduïa', () => {
  const vincles = [pare('rosa', 'anna'), pare('anna', 'nil')]
  expect(dedueix(vincles)).toHaveLength(1)
  expect(dedueix(vincles.slice(1))).toEqual([])
})

test('FAM-7 · en connectar un fill, pregunta per la parella del pare', () => {
  const vincles = [parella('rosa', 'joan'), pare('rosa', 'anna')]
  const esperat = [{ pare: 'joan', fills: ['anna'] }]
  expect(faltaProgenitor('rosa', 'anna', vincles)).toEqual(esperat)
  expect(faltaProgenitor('anna', 'rosa', vincles)).toEqual(esperat)
})

test('FAM-8 · en connectar una parella, pregunta pels fills d\'un de sol', () => {
  const vincles = [pare('rosa', 'anna'), pare('rosa', 'pere'), parella('rosa', 'joan')]
  expect(faltaProgenitor('rosa', 'joan', vincles)).toEqual([{ pare: 'joan', fills: ['anna', 'pere'] }])
})

test('FAM-9 · amb dos progenitors no pregunta res', () => {
  const vincles = [pare('rosa', 'anna'), pare('marc', 'anna'), parella('rosa', 'joan')]
  expect(faltaProgenitor('rosa', 'anna', vincles)).toEqual([])
  expect(faltaProgenitor('rosa', 'joan', vincles)).toEqual([])
})

test.each([
  ['Pere', 'ell', 'del Pere', 'el Pere'],
  ['Rosa', 'ella', 'de la Rosa', 'la Rosa'],
  ['Anna', 'ella', "de l'Anna", "l'Anna"],
  ['Pere', undefined, 'de Pere', 'Pere'],
  ['Anna', undefined, "d'Anna", 'Anna'],
])('FAM-10 · article de %s (%s)', (nom, genere, de, el) => {
  expect(deNom(nom, genere)).toBe(de)
  expect(elNom(nom, genere)).toBe(el)
})

test('FAM-11 · fill, filla, fills o filles', () => {
  expect(paraulaFills([ella, ella])).toBe('filles')
  expect(paraulaFills([ella, ell])).toBe('fills')
  expect(paraulaFills([ella, nose])).toBe('fills')
  expect(paraulaFills([ella])).toBe('filla')
  expect(paraulaFills([ell])).toBe('fill')
  expect(paraulaFills([nose])).toBe('fill/a')
})

test('FAM-12 · nom de pila fins al cognom compartit', () => {
  expect(nomDePila('Pere Joan Roca', [{ nom: 'Ona Roca Vidal' }])).toBe('Pere Joan')
  expect(nomDePila('Pere Joan Roca', [{ nom: 'Ona' }])).toBe('Pere Joan Roca')
})
