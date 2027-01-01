import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { deTipus, grupsInici, petals } from '../src/inici'
import { nomTipus } from '../src/text'

const codi = (nom) => readFileSync(new URL(`../src/${nom}`, import.meta.url), 'utf8')
const el = (id, tipus, atributs = {}) => ({ id, nom: id, tipus, atributs })
const uneix = (origen, desti) => ({ origen, desti, tipus: 'connectat' })
const grup = (id, elements, vincles = []) => grupsInici(elements, vincles).find((g) => g.id === id)

const rosa = el('Rosa', 'protagonista')

test('FR-001 · els sis tipus, sempre en el mateix ordre, encara que siguin buits', () => {
  const ordre = ['Persones', 'Animals', 'Etapes', 'Sabers', 'Moments', 'Llocs']
  expect(grupsInici([rosa], []).map((g) => g.nom)).toEqual(ordre)
  expect(grupsInici([el('Sopa', 'saber'), rosa], []).map((g) => g.nom)).toEqual(ordre)
})

// 005
const AMPLES = [284, 354, 700, 1044] // mòbil petit, mòbil, tauleta i ordinador

test('005 FR-001 · en pètals: angles iguals, i cada tipus al costat de sempre', () => {
  for (const ample of AMPLES) {
    const { centre, llocs, radis } = petals(ample)
    const angles = llocs.map((l) => Math.atan2((l.y - centre.y) / radis.y, (l.x - centre.x) / radis.x))
    angles.forEach((a, i) => {
      const salt = (angles[(i + 1) % 6] - a + 2 * Math.PI) % (2 * Math.PI)
      expect(salt).toBeCloseTo(Math.PI / 3)
    })
    // Persones, Animals i Etapes a dalt; Sabers, Moments i Llocs a baix
    expect(llocs.map((l) => Math.sign(Math.round(l.x - centre.x)) + 0)).toEqual([-1, 0, 1, 1, 0, -1])
    expect(llocs.map((l) => Math.sign(l.y - centre.y))).toEqual([-1, -1, -1, 1, 1, 1])
  }
})

test('005 FR-001 · res no es tapa ni surt de la pantalla', () => {
  const TEXT = 45 // nom i número, sota la foto
  for (const ample of AMPLES) {
    const { node, centre, llocs, alt } = petals(ample)
    const caixes = [...llocs.map((l) => ({ ...l, mida: node })), centre].map((c) => ({
      x0: c.x - c.mida / 2, x1: c.x + c.mida / 2, y0: c.y - c.mida / 2, y1: c.y + c.mida / 2 + TEXT,
    }))
    caixes.forEach((a, i) => {
      expect(a.x0).toBeGreaterThanOrEqual(0)
      expect(a.x1).toBeLessThanOrEqual(ample)
      expect(a.y0).toBeGreaterThanOrEqual(0)
      expect(a.y1).toBeLessThanOrEqual(alt)
      for (const b of caixes.slice(i + 1)) {
        expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0).toBe(true)
      }
    })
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

test('FR-006 i 005 FR-008 · a l\'Inici hi ha la gestió i la llista de tot, sense el nombre de pendents', () => {
  const inici = codi('pantalles/Inici.jsx')
  for (const text of ['+ Nou', 'Tot', 'Fotos', 'Pendents']) expect(inici).toContain(text)
  expect(inici).not.toContain('carregaPendents')
})

test('FR-007 · d\'un element es pot tornar a la llista i al tipus', () => {
  const app = codi('App.jsx')
  expect(app).toMatch(/const ORIGENS = \{[^}]*llista:[^}]*tipus:/)
})

test('FR-008 · un fet es diu «Moment»', () => {
  expect(nomTipus('fet')).toBe('Moment')
})
