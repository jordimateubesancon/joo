import { expect, test, vi } from 'vitest'
import { eliminaAmbConfirmacio, esPotEliminar, haSortit } from '../src/fotos'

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
