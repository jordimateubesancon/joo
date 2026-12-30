import { expect, test } from 'vitest'
import { supabase } from '../../src/supabase'
import { be, creaJo, entra } from './entorn'
import { exigeixLocal } from './local'

test('ENT-1 · una adreça que no és local es rebutja', () => {
  expect(() => exigeixLocal('https://projecte.supabase.co')).toThrow('només poden anar contra Supabase local')
  expect(() => exigeixLocal('https://localhost.exemple.cat')).toThrow()
  expect(exigeixLocal('http://127.0.0.1:54321')).toBe('http://127.0.0.1:54321')
})

test('ENT-2 · un membre només llegeix el seu joO', async () => {
  const meu = await creaJo()
  await creaJo()
  await entra(meu)
  expect(be(await supabase.from('jo').select('id'))).toEqual([{ id: meu.jo }])
})
