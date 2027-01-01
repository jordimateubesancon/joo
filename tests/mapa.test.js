import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { relacionats } from '../src/cerca'
import { deTipus } from '../src/inici'
import { agrupa, cercaLloc, esPosicio, posicioDe, proposta, reparteix } from '../src/mapa'

// ⚖️ Com a fitxa.test.js: es mira el codi per saber què hi ha a cada pantalla, sense navegador simulat.
const codi = (nom) => readFileSync(new URL(`../src/${nom}`, import.meta.url), 'utf8')
const el = (id, tipus, atributs = {}) => ({ id, nom: id, tipus, atributs })
const aqui = { lat: 42.1, lon: 2.5 }

// ─── La posició ────────────────────────────────────────────────────────────

test('una posició són dos números dins dels límits', () => {
  for (const p of [aqui, { lat: -90, lon: 180 }, { lat: 0, lon: 0 }]) expect(esPosicio(p)).toBe(true)
  for (const p of [null, undefined, {}, { lat: 42 }, { lat: '42', lon: '2' }, { lat: 91, lon: 0 }, { lat: 0, lon: -181 }, { lat: NaN, lon: 0 }]) {
    expect(esPosicio(p)).toBe(false)
  }
})

test('una posició no vàlida compta com si no hi fos', () => {
  expect(posicioDe(el('El mas', 'lloc', { posicio: aqui }))).toEqual(aqui)
  expect(posicioDe(el('El mas', 'lloc', { posicio: { lat: 200, lon: 0 } }))).toBeNull()
  expect(posicioDe(el('El mas', 'lloc'))).toBeNull()
})

// ─── Posar-la ──────────────────────────────────────────────────────────────

test('FR-008 · la posició només es posa a «Edita», i només en un lloc', () => {
  expect(codi('pantalles/Fitxa.jsx')).toMatch(/fitxa\.tipus === 'lloc' && \(\s*<PosaPosicio/)
  for (const altra of ['Vista', 'Mapa', 'Tipus', 'Inici', 'Graf']) {
    expect(codi(`pantalles/${altra}.jsx`)).not.toMatch(/PosaPosicio|posaPosicio/)
  }
})

test('FR-009 · un punt tocat no es desa fins que es confirma', () => {
  const posa = codi('pantalles/PosaPosicio.jsx')
  expect(posa).toMatch(/on\('click', \(e\) => setPunt\(/)
  expect(posa).toContain("Posa-l'hi aquí")
  expect(posa).toContain('Cancel·la')
  expect(posa).toContain('Treu del mapa')
})

test('FR-014 · desar o crear un element no demana cap posició', () => {
  expect(codi('pantalles/Fitxa.jsx')).toContain('disabled={desant || !canviat || !form.nom.trim()}')
  expect(codi('pantalles/Llista.jsx')).not.toMatch(/posicio/i)
})

// ─── Mirar el mapa ─────────────────────────────────────────────────────────

const elements = [
  el('Rosa', 'protagonista'),
  el('El mas', 'lloc', { posicio: aqui }),
  el('La platja', 'lloc', { posicio: { lat: 41.9, lon: 3.2 } }),
  el('La font', 'lloc'),
  el('Amagatall', 'lloc', { posicio: aqui, no_graf: true }),
  el('Racó', 'lloc', { no_graf: true }),
  el('La nevada', 'fet', { posicio: aqui }), // havia estat un lloc
]
const vincles = [
  { origen: 'La nevada', desti: 'El mas' },
  { origen: 'La nevada', desti: 'La font' },
]
const ids = (llista) => llista.map((e) => e.id)
const surt = (text) => {
  const { alMapa, altres } = reparteix(elements, relacionats(text, elements, vincles))
  return { alMapa: ids(alMapa), altres: ids(altres) }
}

test('FR-002 i FR-007 · al mapa, els llocs amb posició; la resta, a «Altres llocs»', () => {
  expect(surt('')).toEqual({ alMapa: ['El mas', 'La platja'], altres: ['La font'] })
})

test('FR-006 · la cerca filtra el mapa i «Altres llocs»', () => {
  expect(surt('nevada')).toEqual({ alMapa: ['El mas'], altres: ['La font'] })
  expect(surt('platja')).toEqual({ alMapa: ['La platja'], altres: [] })
  expect(surt('res de res')).toEqual({ alMapa: [], altres: [] })
})

test('SC-004 · entre tots dos hi ha els mateixos llocs que en fotos', () => {
  const { alMapa, altres } = reparteix(elements, null)
  expect(ids([...alMapa, ...altres]).sort()).toEqual(ids(deTipus(elements, 'lloc')).sort())
})

test('FR-005 · els que es tapen van junts, també al mateix punt, i no se\'n perd cap', () => {
  const punts = [
    { id: 'a', x: 0, y: 0 },
    { id: 'b', x: 0, y: 0 },
    { id: 'c', x: 50, y: 30 },
    { id: 'd', x: 300, y: 0 },
  ]
  const grups = agrupa(punts, 80).map(ids)
  expect(grups).toEqual([['a', 'b', 'c'], ['d']])
  expect(agrupa([], 80)).toEqual([])
})

test('FR-005 · dos grups no es tapen entre ells', () => {
  const punts = Array.from({ length: 40 }, (_, i) => ({ id: i, x: (i * 37) % 400, y: (i * 53) % 300 }))
  const grups = agrupa(punts, 80)
  expect(grups.flat()).toHaveLength(40)
  grups.forEach(([a], i) =>
    grups.slice(i + 1).forEach(([b]) => expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(80)),
  )
})

test('FR-001 · es tria entre fotos i mapa només a «Llocs», que des de l\'Inici s\'obre en fotos', () => {
  const tipus = codi('pantalles/Tipus.jsx')
  expect(tipus).toMatch(/tipus === 'lloc' && \(\s*<div className="filtres"/)
  const app = codi('App.jsx')
  expect(app).toContain("const LLOCS_EN_FOTOS = { mode: 'fotos', zona: null }")
  expect(app).toMatch(/setMapa\(LLOCS_EN_FOTOS\)[^}]*setTipus\(t\)/)
})

test('FR-003 · al mapa, la foto i el nom com l\'anomena ella, mai com a HTML', () => {
  const mapa = codi('pantalles/Mapa.jsx')
  expect(mapa).toContain('nomGraf(')
  expect(mapa).toContain('.textContent =')
  expect(mapa).not.toContain('innerHTML')
})

test('FR-004 · la zona es conserva en anar a un lloc i tornar', () => {
  expect(codi('App.jsx')).toMatch(/\[mapa, setMapa\] = useState/)
  expect(codi('pantalles/Mapa.jsx')).toMatch(/on\('moveend'/)
})

test('FR-007 i SC-005 · «Altres llocs» no diu quants en són ni que falti res', () => {
  const tipus = codi('pantalles/Tipus.jsx')
  expect(tipus).toContain('<h2>Altres llocs</h2>')
  for (const nom of ['Tipus', 'Mapa']) expect(codi(`pantalles/${nom}.jsx`)).not.toMatch(/sense posició|en falt|pendent/i)
})

test('FR-017 i FR-018 · el mapa cita l\'origen, i si falla ho diu sense detalls', () => {
  const llenc = codi('pantalles/llencMapa.js')
  expect(llenc).toMatch(/OpenStreetMap<\/a> contributors/)
  expect(llenc).toContain("'tileerror'")
  expect(llenc).toMatch(/AVIS_MAPA = '[^']*'/)
})

// ─── La proposta de les fotos ──────────────────────────────────────────────

const foto = (lat, lon) => ({ lat, lon })

test('FR-010 · sense cap foto amb posició, no hi ha proposta', () => {
  expect(proposta([])).toBeNull()
  expect(proposta([foto(null, null), {}])).toBeNull()
})

test('FR-010 · es proposa l\'indret on se\'n van fer més, sense que una de lluny el desviï', () => {
  const p = proposta([foto(48.85, 2.35), foto(42.1, 2.5), foto(42.101, 2.5), foto(null, null), foto(42.1, 2.501), foto(42.101, 2.501)])
  expect(p.lat).toBeCloseTo(42.1005, 6)
  expect(p.lon).toBeCloseTo(2.5005, 6)
})

test('FR-010 · a més de 500 m ja és un altre indret, i en un empat mana la primera foto', () => {
  // 0,004° de latitud són uns 445 m; 0,005°, uns 556
  expect(proposta([foto(42, 2), foto(42.004, 2)]).lat).toBeCloseTo(42.002, 6)
  expect(proposta([foto(42, 2), foto(42.005, 2)])).toEqual({ lat: 42, lon: 2 })
})

test('FR-011 · la proposta només surt a «Edita», i si el lloc no té posició', () => {
  expect(codi('pantalles/PosaPosicio.jsx')).toContain('posicio ? null : proposta(element.fotos)')
  for (const altra of ['Vista', 'Mapa', 'Tipus']) expect(codi(`pantalles/${altra}.jsx`)).not.toContain('proposta')
})

// ─── La cerca per nom ──────────────────────────────────────────────────────

describe('cerca per nom', () => {
  const respon = (cos, ok = true) => vi.fn(async () => ({ ok, status: ok ? 200 : 429, json: async () => cos }))

  let hora = Date.now()
  // Cada test comença molt després de l'anterior: el torn de la cerca es recorda entre tests
  beforeEach(() => vi.useFakeTimers({ now: (hora += 1e6) }))
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  /** Busca sense esperar de debò el segon entre peticions. */
  async function busca(text) {
    const resultat = cercaLloc(text).catch((err) => err)
    await vi.advanceTimersByTimeAsync(1000)
    return resultat
  }

  test('FR-015 i FR-016 · només s\'envia el text, i res més que digui qui busca', async () => {
    vi.stubGlobal('fetch', respon([]))
    await busca('  Vilanova & Cia ')
    expect(fetch).toHaveBeenCalledTimes(1)
    const [adreca, opcions] = fetch.mock.calls[0]
    expect(Object.fromEntries(new URL(adreca).searchParams)).toEqual({
      q: 'Vilanova & Cia', format: 'jsonv2', limit: '5', 'accept-language': 'ca',
    })
    expect(Object.keys(opcions)).toEqual(['signal'])
  })

  test('les coordenades arriben com a text i es donen com a números; les no vàlides, fora', async () => {
    vi.stubGlobal('fetch', respon([
      { lat: '42.1', lon: '2.5', display_name: 'Riudeprova, Comarca', place_id: 1 },
      { lat: 'x', lon: '2', display_name: 'Trencat' },
    ]))
    expect(await busca('Riudeprova')).toEqual([{ nom: 'Riudeprova, Comarca', lat: 42.1, lon: 2.5 }])
  })

  test('una cerca ja feta no es repeteix, i un text buit no envia res', async () => {
    vi.stubGlobal('fetch', respon([{ lat: '1', lon: '1', display_name: 'Repetit' }]))
    await busca('repetit')
    expect(await busca('repetit ')).toHaveLength(1)
    expect(await busca('   ')).toEqual([])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  test('com a màxim, una petició per segon', async () => {
    vi.stubGlobal('fetch', respon([]))
    await busca('u')
    cercaLloc('dos')
    cercaLloc('tres')
    await vi.advanceTimersByTimeAsync(0)
    expect(fetch).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(900)
    expect(fetch).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(200)
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  test('FR-017 · si falla, ho diu sense codis, i es pot tornar a provar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', respon([], false))
    const error = await busca('falla')
    expect(error.message).toBe('Ara no s\'ha pogut buscar.')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    expect((await busca('falla')).message).toBe('Ara no s\'ha pogut buscar.')
    vi.stubGlobal('fetch', respon([]))
    expect(await busca('falla')).toEqual([])
  })

  test('FR-015 i FR-018 · es busca en prémer «Busca», el camp surt buit i se cita l\'origen', () => {
    const posa = codi('pantalles/PosaPosicio.jsx')
    expect(posa.match(/cercaLloc\(/g)).toHaveLength(1)
    expect(posa).toContain('onSubmit={busca}')
    expect(posa).toMatch(/\[text, setText\] = useState\(''\)/)
    expect(posa).toContain('© OpenStreetMap contributors')
  })
})
