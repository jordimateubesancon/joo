// La lògica de la família, sense React. Només compten dues dades, pare/mare i parella; la
// resta (germans, avis i néts) es dedueix cada vegada i no es desa enlloc: si es corregeix
// un pare, tot s'actualitza sol. No es dedueix res més (ni cosins, ni gendres, ni cunyats).
import { ROLS, rolDe } from './relacions'

const PARES = 'rel:pares'
const PARELLA = 'rel:parella'

/** { clau: Set } a partir de parelles [clau, valor]. */
function perClau(parelles) {
  const m = new Map()
  for (const [k, v] of parelles) m.set(k, (m.get(k) ?? new Set()).add(v))
  return m
}

/** Els pares de cadascú: Map(fill → Set(pares)). */
export const paresDe = (vincles) => perClau(vincles.filter((v) => v.tipus === PARES).map((v) => [v.desti, v.origen]))

/** Els vincles que es dedueixen dels pares. No hi són els que ja s'han dit a mà. */
export function dedueix(vincles) {
  const clau = (a, b) => [a, b].sort().join(' ')
  const dits = new Set(vincles.filter((v) => ROLS.some((r) => r.tipus === v.tipus)).map((v) => clau(v.origen, v.desti)))
  const nous = []
  const afegeix = (origen, desti, tipus) => {
    if (origen === desti || dits.has(clau(origen, desti))) return
    dits.add(clau(origen, desti))
    nous.push({ origen, desti, tipus, deduit: true })
  }
  const pares = paresDe(vincles)
  const fills = perClau(vincles.filter((v) => v.tipus === PARES).map((v) => [v.origen, v.desti]))
  for (const [fill, seus] of pares)
    for (const pare of seus) {
      for (const avi of pares.get(pare) ?? []) afegeix(avi, fill, 'rel:avis')
      for (const germa of fills.get(pare)) afegeix(fill, germa, 'rel:germans')
    }
  return nous
}

/** El que es dedueix per a una persona: Map(altra → id del rol que hi té). */
export function deduitsDe(id, vincles) {
  const m = new Map()
  for (const v of dedueix(vincles)) {
    if (v.origen === id) m.set(v.desti, rolDe(v.tipus, true).id)
    else if (v.desti === id) m.set(v.origen, rolDe(v.tipus, false).id)
  }
  return m
}

/**
 * Després de dir que `a` i `b` són pare i fill, o parella: a qui potser li falta l'altre
 * progenitor. [{ pare, fills }], per preguntar "També és filla de la Teresa?". No es dona per
 * fet: pot ser fill d'una altra relació.
 */
export function faltaProgenitor(a, b, vincles) {
  const pares = paresDe(vincles)
  const parelles = perClau(
    vincles.filter((v) => v.tipus === PARELLA).flatMap((v) => [[v.origen, v.desti], [v.desti, v.origen]]),
  )
  const nomes = (fill, pare) => pares.get(fill)?.size === 1 && pares.get(fill).has(pare)
  const preguntes = []
  for (const [x, y] of [[a, b], [b, a]]) {
    if (pares.get(y)?.has(x) && nomes(y, x))
      for (const parella of parelles.get(x) ?? []) if (parella !== y) preguntes.push({ pare: parella, fills: [y] })
    if (parelles.get(x)?.has(y)) {
      const fills = [...pares.keys()].filter((f) => f !== y && nomes(f, x))
      if (fills.length) preguntes.push({ pare: y, fills })
    }
  }
  return preguntes
}

/**
 * El nom de pila d'un pare o una mare, si es pot saber: fins al cognom que comparteix amb
 * algun fill ("Joan Carles Paris", de la "Júlia Paris Mateu" → "Joan Carles"). Si no, sencer.
 */
export function nomDePila(nom, fills) {
  const cognoms = new Set(fills.flatMap((f) => (f.nom ?? '').split(' ').slice(1)))
  const paraules = (nom ?? '').split(' ')
  const i = paraules.findIndex((p, n) => n > 0 && cognoms.has(p))
  return i > 0 ? paraules.slice(0, i).join(' ') : nom || '(sense nom)'
}

/** "del Joan", "de la Teresa", "de l'Anna"; sense saber si és ell o ella, "de Joan". */
export function deNom(nom, genere) {
  const vocal = /^h?[aeiouàèéíòóú]/i.test(nom)
  if (!genere) return vocal ? `d'${nom}` : `de ${nom}`
  if (vocal) return `de l'${nom}`
  return genere === 'ell' ? `del ${nom}` : `de la ${nom}`
}

/** "al Joan", "a la Nicole", "a l'Anna"; sense saber si és ell o ella, "a Joan". */
export const aNom = (nom, genere) => deNom(nom, genere).replace(/^del /, 'al ').replace(/^(de |d')/, 'a ')

/** "el Joan", "la Nicole", "l'Anna"; sense saber si és ell o ella, "Joan". Si ja porta article, igual. */
export const elNom = (nom, genere) =>
  /^(la |el |en |na |l['’])/i.test(nom)
    ? nom
    : deNom(nom, genere).replace(/^del /, 'el ').replace(/^(de |d')/, '')

/** "la Mariona, la Rut i la Joana" */
export function llista(noms) {
  return noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} i ${noms.at(-1)}`
}

/** "fill", "filla", "fills" o "filles", segons quants són i si totes són ella. */
export function paraulaFills(fills) {
  const totes = fills.every((f) => f.atributs?.genere === 'ella')
  if (fills.length > 1) return totes ? 'filles' : 'fills'
  return totes ? 'filla' : fills[0]?.atributs?.genere === 'ell' ? 'fill' : 'fill/a'
}
