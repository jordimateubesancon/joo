// Càlculs del mapa dels llocs, sense React ni Leaflet.
import { deTipus } from './inici'

export const esPosicio = (p) =>
  Number.isFinite(p?.lat) && Number.isFinite(p?.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180

/** On és un lloc: { lat, lon }, o null si no se sap. */
export const posicioDe = (e) => (esPosicio(e.atributs?.posicio) ? e.atributs.posicio : null)

/** Els llocs que es miren amb ella: els que van al mapa i els que no tenen posició. `cerca`: de `relacionats`. */
export function reparteix(elements, cerca) {
  const llocs = deTipus(elements, 'lloc').filter((e) => !cerca || cerca.surten.has(e.id))
  return { alMapa: llocs.filter(posicioDe), altres: llocs.filter((e) => !posicioDe(e)) }
}

/**
 * Ajunta els punts ({ x, y, … }, en píxels) que es taparien: els que són a menys de `distancia` del
 * primer del grup, que és on es dibuixa.
 */
export function agrupa(punts, distancia) {
  const grups = []
  for (const p of punts) {
    const grup = grups.find(([q]) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < distancia)
    if (grup) grup.push(p)
    else grups.push([p])
  }
  return grups
}

const RADI = 500 // metres: més a prop, dues fotos són del mateix indret

/** Metres entre dues posicions. */
function distancia(a, b) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

/**
 * On sembla que és un lloc, segons les seves fotos: el punt mitjà de l'indret on se'n van fer més, o
 * null. Només es proposa: algú ho ha de confirmar.
 */
export function proposta(fotos) {
  const punts = fotos.filter(esPosicio)
  const grups = punts.map((p) => punts.filter((q) => distancia(p, q) < RADI))
  const gran = grups.reduce((a, b) => (b.length > a.length ? b : a), [])
  if (!gran.length) return null
  const mitjana = (clau) => gran.reduce((suma, p) => suma + p[clau], 0) / gran.length
  return { lat: mitjana('lat'), lon: mitjana('lon') }
}

// Condicions d'ús: https://operations.osmfoundation.org/policies/nominatim/
// Com a màxim una petició per segon, mai mentre s'escriu, i sense dades personals.
const CERCA = import.meta.env.VITE_CERCA_URL || 'https://nominatim.openstreetmap.org/search'
const ENTRE_CERQUES = 1000
const fetes = new Map() // text → resultats, mentre joO és obert
let torn = 0 // quan es pot fer la petició següent

/** Busca un lloc pel nom: [{ nom, lat, lon }]. Només s'envia el text. */
export async function cercaLloc(text) {
  const q = text.trim()
  if (!q) return []
  if (fetes.has(q)) return fetes.get(q)
  const ara = Date.now()
  const espera = Math.max(0, torn - ara)
  torn = ara + espera + ENTRE_CERQUES
  if (espera) await new Promise((r) => setTimeout(r, espera))
  try {
    const adreca = new URL(CERCA)
    for (const [k, v] of Object.entries({ q, format: 'jsonv2', limit: 5, 'accept-language': 'ca' })) adreca.searchParams.set(k, v)
    const resposta = await fetch(adreca, { signal: AbortSignal.timeout(10000) })
    if (!resposta.ok) throw new Error(`La cerca ha respost ${resposta.status}`)
    const llocs = (await resposta.json())
      .map((r) => ({ nom: r.display_name, lat: parseFloat(r.lat), lon: parseFloat(r.lon) }))
      .filter(esPosicio)
    fetes.set(q, llocs)
    return llocs
  } catch (err) {
    console.error(err)
    throw new Error('Ara no s\'ha pogut buscar.')
  }
}
