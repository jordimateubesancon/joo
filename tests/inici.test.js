import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { disposicio } from '../src/graf'
import { deTipus, grupsInici } from '../src/inici'
import { nomTipus } from '../src/text'

const codi = (nom) => readFileSync(new URL(`../src/${nom}`, import.meta.url), 'utf8')
const el = (id, tipus, atributs = {}) => ({ id, nom: id, tipus, atributs })
const uneix = (origen, desti) => ({ origen, desti, tipus: 'connectat' })
const grup = (id, elements, vincles = []) => grupsInici(elements, vincles).find((g) => g.id === id)

const rosa = el('Rosa', 'protagonista')

test('FR-001 · els sis tipus, sempre en el mateix ordre, encara que siguin buits', () => {
  const ordre = ['Persones', 'Animals', 'Etapes', 'Llocs', 'Moments', 'Sabers']
  expect(grupsInici([rosa], []).map((g) => g.nom)).toEqual(ordre)
  expect(grupsInici([el('Sopa', 'saber'), rosa], []).map((g) => g.nom)).toEqual(ordre)
})

test('FR-001 · tres a dalt i tres a baix de la protagonista, al mòbil i a l\'ordinador', () => {
  for (const ample of [340, 900]) {
    const { centre, llocs } = disposicio(ample, grupsInici([rosa], []))
    expect(llocs.map((l) => Math.sign(l.y - centre.y))).toEqual([-1, -1, -1, 1, 1, 1])
  }
})

test('FR-002 · un tipus buit no té cap membre, i la pantalla no hi posa cap número', () => {
  expect(grup('saber', [rosa]).membres).toEqual([])
  expect(codi('pantalles/Inici.jsx')).toContain('g.membres.length > 0 && <small>')
})

test('FR-003 · el que no surt al graf no compta', () => {
  const elements = [rosa, el('Sopa', 'saber'), el('Flam', 'saber', { no_graf: true })]
  expect(grup('saber', elements).membres.map((e) => e.id)).toEqual(['Sopa'])
})

test('FR-003 · de persones, només compten les que es troben pel graf, sense la protagonista', () => {
  const elements = [rosa, el('Pau', 'persona'), el('Mar', 'persona'), el('Solta', 'persona')]
  const vincles = [uneix('Rosa', 'Pau'), uneix('Mar', 'Pau')]
  expect(grup('persona', elements, vincles).membres.map((e) => e.id)).toEqual(['Mar', 'Pau'])
})

test('FR-003 · no s\'arriba a ningú passant per un element que no surt al graf', () => {
  const elements = [rosa, el('Pau', 'persona', { no_graf: true }), el('Mar', 'persona')]
  expect(grup('persona', elements, [uneix('Rosa', 'Pau'), uneix('Pau', 'Mar')]).membres).toEqual([])
})

test('FR-004 · les etapes, per ordre de vida', () => {
  const elements = [el('A', 'etapa', { ordre: 2 }), el('B', 'etapa', { ordre: 1 })]
  expect(deTipus(elements, 'etapa').map((e) => e.id)).toEqual(['B', 'A'])
})

test('FR-004 · dins d\'un tipus, el nom com l\'anomena ella', () => {
  expect(codi('pantalles/Tipus.jsx')).toContain('nomGraf(e)')
})

test('FR-005 i FR-006 · a l\'Inici hi ha el cercador i la gestió, sense el nombre de pendents', () => {
  const inici = codi('pantalles/Inici.jsx')
  for (const text of ['Busca…', '+ Nou', 'Fotos', 'Pendents']) expect(inici).toContain(text)
  expect(inici).not.toContain('carregaPendents')
})

test('FR-007 · d\'un element es pot tornar a la llista i al tipus', () => {
  const app = codi('App.jsx')
  expect(app).toMatch(/const ORIGENS = \{[^}]*llista:[^}]*tipus:/)
})

test('FR-008 · un fet es diu «Moment»', () => {
  expect(nomTipus('fet')).toBe('Moment')
})
