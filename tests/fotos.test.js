import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import {
  accions, ambFiltre, AVIS_AMAGAR, eliminaAmbConfirmacio, esPotEliminar, esRebuig, haSortit, INICI, perFiltre, vigilaTancament,
} from '../src/fotos'
import AvisEliminacio from '../src/pantalles/AvisEliminacio'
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
  const [a, b] = [{ id: 'a', elements: [] }, { id: 'b', elements: [] }]
  expect(await eliminaAmbConfirmacio([a], no, elimina)).toBe(false)
  expect(no).toHaveBeenCalledWith('Vols eliminar per sempre aquesta foto? No es podrà recuperar.')
  expect(elimina).not.toHaveBeenCalled()

  const si = vi.fn(() => true)
  expect(await eliminaAmbConfirmacio([a, b], si, elimina)).toBe(true)
  expect(si).toHaveBeenCalledWith('Vols eliminar per sempre aquestes 2 fotos? No es podran recuperar.')
  expect(elimina).toHaveBeenCalledWith([a, b])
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

test('002 FR-005, 003 FR-001 · amb amagades triades: tornar-les a mostrar i, després, eliminar-les per sempre', () => {
  expect(accions('amagades', FOTOS, ['amagada'])).toEqual(['mostra', 'eliminaSempre'])
  expect(accions('amagades', FOTOS, ['amagada', 'amagada-solta'])).toEqual(['mostra', 'eliminaSempre'])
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

// ─── 003 · Eliminar per sempre ─────────────────────────────────────────────

test('003 FR-002 · l\'avís diu a quins elements tornarien a sortir, una sola vegada cadascun', async () => {
  const no = vi.fn(() => false)
  const festa = { id: 'festa', nom: 'La festa' }
  await eliminaAmbConfirmacio([{ elements: [casa] }, { elements: [casa, festa] }], no, vi.fn())
  expect(no.mock.calls[0][0]).toBe(
    'Vols eliminar per sempre aquestes 2 fotos? No es podran recuperar.\n\nSón fotos de: La casa, La festa.',
  )
})

test('003 FR-010 · les visibles que han sortit en un element no ofereixen mai eliminar', () => {
  for (const filtre of ['sense', 'totes']) {
    expect(accions(filtre, FOTOS, ['posada'])).not.toContain('elimina')
    expect(accions(filtre, FOTOS, ['solta', 'posada'])).not.toContain('elimina')
    expect(accions(filtre, FOTOS, ['solta'])).not.toContain('eliminaSempre')
  }
})

const avis = (eliminacio) => renderToStaticMarkup(createElement(AvisEliminacio, { eliminacio }))

test('003 FR-009 · mentre elimina i si no ha acabat, adverteix de no tancar joO', () => {
  expect(avis(null)).toBe('')
  const enCurs = avis({ fotos: [{}], enCurs: true })
  expect(enCurs).toContain('No tanquis joO')
  expect(enCurs).not.toContain('Torna-ho a provar')
  const perAcabar = avis({ fotos: [{}], enCurs: false })
  expect(perAcabar).toContain('No tanquis joO')
  expect(perAcabar).toContain('Torna-ho a provar')
})

test('003 FR-009 · el navegador demana confirmació per tancar només si queda alguna cosa per esborrar', () => {
  const finestra = new EventTarget()
  const tanca = () => {
    const ev = new Event('beforeunload', { cancelable: true })
    finestra.dispatchEvent(ev)
    return ev.defaultPrevented
  }
  vigilaTancament(finestra, null)
  expect(tanca()).toBe(false)
  const deixa = vigilaTancament(finestra, { fotos: [{}], enCurs: false })
  expect(tanca()).toBe(true)
  deixa()
  expect(tanca()).toBe(false)
})

test('003 FR-009 · un rebuig de la base de dades no es torna a provar; un tall de connexió, sí', () => {
  expect(esRebuig({ code: 'P0001' })).toBe(true)
  expect(esRebuig({ code: '23503' })).toBe(true)
  expect(esRebuig({ code: '', message: 'TypeError: Failed to fetch' })).toBe(false)
  expect(esRebuig({ code: 'PGRST301' })).toBe(false)
  expect(esRebuig(new Error('xarxa'))).toBe(false)
})
