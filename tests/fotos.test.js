import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { accions, ambFiltre, AVIS_AMAGAR, eliminaAmbConfirmacio, esPotEliminar, haSortit, INICI, perFiltre } from '../src/fotos'
import FiltresFotos from '../src/pantalles/FiltresFotos'

test('FR-005 · una foto ha sortit si té algun vincle, també amagat o amb l\'element amagat', () => {
  expect(haSortit([])).toBe(false)
  expect(haSortit([{ amagat: false, element: { amagat: false } }])).toBe(true)
  expect(haSortit([{ amagat: true, element: { amagat: false } }])).toBe(true)
  expect(haSortit([{ amagat: false, element: { amagat: true } }])).toBe(true)
})

test('FR-006 · només es pot eliminar si cap de les triades no ha sortit mai', () => {
  const fotos = [{ id: 'nova', haSortit: false }, { id: 'nova2', haSortit: false }, { id: 'treta', haSortit: true }]
  expect(esPotEliminar(fotos, ['nova', 'nova2'])).toBe(true)
  expect(esPotEliminar(fotos, ['treta'])).toBe(false)
  expect(esPotEliminar(fotos, ['nova', 'treta'])).toBe(false)
  expect(esPotEliminar(fotos, [])).toBe(false)
  expect(esPotEliminar(fotos, ['desconeguda'])).toBe(false)
})

test('FR-008 · eliminar demana confirmació i avisa que no es podran recuperar', async () => {
  const elimina = vi.fn()
  const no = vi.fn(() => false)
  expect(await eliminaAmbConfirmacio(['a'], no, elimina)).toBe(false)
  expect(no).toHaveBeenCalledWith('Vols eliminar aquesta foto? No es podrà recuperar.')
  expect(elimina).not.toHaveBeenCalled()

  const si = vi.fn(() => true)
  expect(await eliminaAmbConfirmacio(['a', 'b'], si, elimina)).toBe(true)
  expect(si).toHaveBeenCalledWith('Vols eliminar aquestes 2 fotos? No es podran recuperar.')
  expect(elimina).toHaveBeenCalledWith(['a', 'b'])
})

// ─── 002 · Amagades ────────────────────────────────────────────────────────

const casa = { id: 'casa', nom: 'La casa' }
const FOTOS = [
  { id: 'solta', amagada: false, haSortit: false, elements: [] },
  { id: 'posada', amagada: false, haSortit: true, elements: [casa] },
  { id: 'amagada', amagada: true, haSortit: true, elements: [casa] },
  { id: 'amagada-solta', amagada: true, haSortit: false, elements: [] },
]
const ids = (fotos) => fotos.map((f) => f.id)

test('002 FR-002, FR-003 · les amagades surten totes a «Amagades», i enlloc més', () => {
  const { sense, totes, amagades } = perFiltre(FOTOS)
  expect(ids(sense)).toEqual(['solta'])
  expect(ids(totes)).toEqual(['solta', 'posada'])
  expect(ids(amagades)).toEqual(['amagada', 'amagada-solta'])
})

test('002 FR-001 · «Amagades» és sempre l\'últim filtre, amb el número, encara que sigui zero', () => {
  const textos = (fotos) =>
    [...renderToStaticMarkup(createElement(FiltresFotos, { grups: perFiltre(fotos), filtre: 'sense' }))
      .matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, text]) => text)
  expect(textos(FOTOS)).toEqual(['Per dir de què són (1)', 'Totes (2)', 'Amagades (2)'])
  expect(textos([])).toEqual(['Per dir de què són (0)', 'Totes (0)', 'Amagades (0)'])
})

test('002 FR-004 · «Fotos» no s\'obre mai per «Amagades»', () => {
  expect(INICI).toEqual({ filtre: 'sense', triades: [] })
})

test('002 FR-005, FR-007 · amb amagades triades, només es poden tornar a mostrar', () => {
  expect(accions('amagades', FOTOS, ['amagada'])).toEqual(['mostra'])
  expect(accions('amagades', FOTOS, ['amagada', 'amagada-solta'])).toEqual(['mostra'])
  expect(accions('totes', FOTOS, ['posada'])).toEqual(['sonDe', 'amaga'])
  expect(accions('sense', FOTOS, ['solta'])).toEqual(['sonDe', 'elimina'])
  expect(accions('amagades', FOTOS, [])).toEqual([])
})

test('002 FR-010 · canviar de filtre buida la tria; tocar el mateix, no', () => {
  const estat = { filtre: 'totes', triades: ['posada'] }
  expect(ambFiltre(estat, 'amagades')).toEqual({ filtre: 'amagades', triades: [] })
  expect(ambFiltre(estat, 'totes')).toEqual(estat)
})

test('002 FR-009 · l\'avís d\'amagar diu que no s\'esborren i on es trobaran', () => {
  expect(AVIS_AMAGAR).toMatch(/[Nn]o s'esborren/)
  expect(AVIS_AMAGAR).toContain('«Amagades»')
})
