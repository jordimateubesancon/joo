import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { cercaAnell, relacionats } from '../src/cerca'
import { MAX_ANELL, anell, disposicio } from '../src/graf'
import { grupsInici } from '../src/inici'

const codi = (nom) => readFileSync(new URL(`../src/${nom}`, import.meta.url), 'utf8')
const el = (id, tipus, atributs = {}) => ({ id, nom: id, tipus, atributs })
const uneix = (origen, desti, tipus = 'connectat') => ({ origen, desti, tipus })

const elements = [
  el('Rosa', 'protagonista'),
  el('Mar', 'persona'),
  el('Pau', 'persona'),
  el('Solta', 'persona'),
  el('El mas', 'lloc'),
  el('La nevada', 'fet', { com_lanomena: 'Quan va nevar' }),
  el('Secret nevat', 'fet', { no_graf: true }),
]
const vincles = [
  uneix('Rosa', 'Mar', 'rel:pares'),
  uneix('Rosa', 'Pau', 'rel:pares'),
  uneix('Mar', 'La nevada'),
  uneix('La nevada', 'El mas'),
  uneix('Mar', 'Secret nevat'),
]
const queden = (text) => [...relacionats(text, elements, vincles).surten].sort()
const alGraf = (text, pas = 'Rosa') =>
  cercaAnell(anell(pas, elements, vincles), relacionats(text, elements, vincles), elements, pas)

test('FR-003 · queden el que es busca i el que hi està connectat directament', () => {
  expect(queden('nevada')).toEqual(['El mas', 'La nevada', 'Mar'])
})

test('FR-003 · sense accents, majúscules ni espais, i també com l\'anomena ella', () => {
  expect(queden('NÈVADA')).toEqual(queden('nevada'))
  expect(queden('elmas')).toContain('El mas')
  expect(queden('quan va')).toContain('La nevada')
})

test('FR-003 · el que no surt al graf no es troba mai', () => {
  expect(relacionats('secret', elements, vincles).coincidents).toEqual([])
  expect(queden('mar')).not.toContain('Secret nevat')
})

test('FR-004 · sense text, o només amb espais o signes, no es filtra res', () => {
  for (const text of ['', '  ', '·']) expect(relacionats(text, elements, vincles)).toBe(null)
  const voltant = anell('Rosa', elements, vincles)
  expect(cercaAnell(voltant, null, elements, 'Rosa')).toEqual({ voltant, falten: 0 })
})

test('FR-004 · al graf, els que queden conserven el lloc entre ells', () => {
  const abans = disposicio(354, anell('Rosa', elements, vincles))
  const { voltant } = alGraf('nevada')
  const ara = disposicio(354, voltant)
  const i = anell('Rosa', elements, vincles).findIndex((v) => v.pas === 'Mar')
  const j = voltant.findIndex((v) => v.pas === 'Mar')
  expect(ara.llocs[j].x).toBe(abans.llocs[i].x)
  expect(ara.llocs[j].y - ara.centre.y).toBe(abans.llocs[i].y - abans.centre.y)
  expect(voltant.find((v) => v.pas === 'Pau').fora).toBe(true)
})

test('FR-005 · el que no era al voltant surt a dalt, primer el que porta el nom', () => {
  const { voltant } = alGraf('nevada')
  const nous = voltant.filter((v) => v.zona === 'trobats')
  expect(nous.map((v) => v.pas)).toEqual(['La nevada', 'El mas'])
  const d = disposicio(354, voltant)
  voltant.forEach((v, i) => v.zona === 'trobats' && expect(d.llocs[i].y).toBeLessThan(d.centre.y))
})

test('FR-005 · dins d\'un grup, només queden els membres relacionats', () => {
  const fills = Array.from({ length: 8 }, (_, i) => el(`Fill ${i}`, 'persona'))
  const tots = [elements[0], ...fills]
  const v = fills.map((f) => uneix('Rosa', f.id, 'rel:pares'))
  const voltant = anell('Rosa', tots, v)
  expect(voltant).toHaveLength(1)
  // Es filtra a mà: buscar un fill també troba la protagonista, no els germans (aquí no es dedueixen)
  const ara = cercaAnell(voltant, relacionats('fill 3', tots, v), tots, 'Rosa').voltant
  expect(ara[0].membres.map((m) => m.id)).toEqual(['Fill 3'])
  expect(ara).toHaveLength(1)
})

test('FR-005 · com a màxim dotze de nous, i es diu quants en falten', () => {
  const molts = [elements[0], ...Array.from({ length: 15 }, (_, i) => el(`Lloc ${i}`, 'lloc'))]
  const { voltant, falten } = cercaAnell([], relacionats('lloc', molts, []), molts, 'Rosa')
  expect(voltant).toHaveLength(MAX_ANELL)
  expect(falten).toBe(3)
})

test('FR-006 · a l\'Inici, cada grup només té el que hi té relació', () => {
  const grups = grupsInici(elements, vincles, relacionats('nevada', elements, vincles))
  const n = Object.fromEntries(grups.map((g) => [g.id, g.membres.length]))
  expect(n).toEqual({ persona: 1, animal: 0, etapa: 0, lloc: 1, fet: 1, saber: 0 })
})

test('FR-006 · una persona sense connectar es troba buscant-la', () => {
  const persones = (cerca) => grupsInici(elements, vincles, cerca).find((g) => g.id === 'persona').membres
  expect(persones(null).map((e) => e.id)).not.toContain('Solta')
  expect(persones(relacionats('solta', elements, vincles)).map((e) => e.id)).toEqual(['Solta'])
})

test('FR-002 i FR-007 · les tres pantalles tenen el cercador, i des d\'allà es pot crear', () => {
  for (const p of ['Inici', 'Graf', 'Tipus']) expect(codi(`pantalles/${p}.jsx`)).toContain('<Busca ')
  const busca = codi('pantalles/Busca.jsx')
  expect(busca).toContain("Crea'l")
  expect(busca).toContain('enCrear(text)')
})

test('005 FR-010 · el cercador té una «x» que esborra el text, només quan n\'hi ha', () => {
  const camp = codi('pantalles/CampCerca.jsx')
  expect(camp).toContain('{text && (')
  expect(camp).toContain("setText('')")
  expect(camp).toContain('aria-label="Esborra la cerca"')
  for (const p of ['Busca', 'Llista']) expect(codi(`pantalles/${p}.jsx`)).toContain('<CampCerca ')
})
