// Càlculs de la vista graf, sense React: qui surt al voltant del centre i on es posa.
import { deNom, llista, nomDePila, paraulaFills, paresDe } from './familia'
import { ROLS, esPersona, esViu, llegeixVincle, paraulaRol, rolDe } from './relacions'
import { TIPUS, nomGraf } from './text'

export const esRol = (grup) => ROLS.some((r) => r.id === grup)

/** Amb més connexions que aquestes, s'agrupen: poques coses alhora. */
export const MAX_SENSE_GRUPS = 6
/** Els que caben al voltant dins d'un grup; si n'hi ha més, es passa pàgina. */
export const MAX_ANELL = 12

/**
 * Els grups, en l'ordre en què surten. Les persones s'agrupen per la relació amb qui hi ha al
 * centre (fills, néts, amics…) i no com a "persones"; 'persona' són les que no en tenen cap.
 */
const GRUPS = ['parella', 'fill', 'net', 'pare', 'avi', 'germa', 'amic', 'persona', 'animal', 'lloc', 'etapa', 'fet', 'saber']

/**
 * Un pas del camí és el text "id" (un element al centre), "id#grup" (un grup dels seus
 * connectats) o "id#grup#2" (la segona pàgina d'un grup molt gran). Els néts van per
 * famílies: "id#net@fill" són els que són fills d'aquell fill.
 */
export function llegeixPas(pas) {
  const [id, g = null, pag = '1'] = pas.split('#')
  const [grup, familia = null] = g?.split('@') ?? [null]
  return { id, grup, familia, pag: Number(pag) }
}

/** Ordena per grups: [{ grup, membres }], sense els buits. */
export const perGrups = (tots) =>
  GRUPS.map((grup) => ({ grup, membres: tots.filter((v) => v.grup === grup) })).filter((g) => g.membres.length)

/**
 * "Fills", "Netes" (si totes són ella), "Llocs"… o en singular si només n'hi ha un.
 * `tots`: tots els connectats del centre, { grup, element }.
 */
export function nomGrup(grup, tots) {
  const rol = ROLS.find((r) => r.id === grup)
  const membres = tots.filter((v) => v.grup === grup)
  if (membres.length === 1 && grup !== 'persona') {
    const u = rol ? paraulaRol(rol, membres[0].element.atributs.genere) : TIPUS.find((t) => t.id === grup)?.u ?? ''
    return u.charAt(0).toUpperCase() + u.slice(1)
  }
  if (rol) return rol.grup[membres.every((v) => v.element.atributs.genere === 'ella') ? 1 : 0]
  if (grup === 'persona' && tots.some((v) => ROLS.some((r) => r.id === v.grup))) return 'Altres persones'
  return TIPUS.find((t) => t.id === grup)?.pl ?? ''
}

export function nomPas(pas, elements, vincles) {
  const { id, grup, familia, pag } = llegeixPas(pas)
  if (!grup) return nomGraf(elements.find((e) => e.id === id) ?? {})
  const tots = veins(id, elements, vincles)
  const nom = familia
    ? (families(id, tots.filter((v) => v.grup === grup), elements, vincles).find((f) => f.fill === familia)?.nom ?? '')
    : nomGrup(grup, tots)
  return pag > 1 ? `${nom} (${pag})` : nom
}

/** Afegeix un pas al camí. Si ja hi era, es retalla fins allà: sense bucles. */
export function avanca(cami, pas) {
  const i = cami.indexOf(pas)
  return i >= 0 ? cami.slice(0, i + 1) : [...cami, pas]
}

/** Treu del camí els elements que ja no hi són i hi posa sempre la protagonista al davant. */
export function netejaCami(cami, arrel, perId) {
  const net = cami.filter((p) => perId.has(llegeixPas(p).id))
  return net[0] === arrel ? net : [arrel]
}

/**
 * Elements connectats amb `id`, cadascun una sola vegada, en l'ordre dels grups i, dins de
 * cada grup, en el d'`elements`: { pas, element, vincle (com es llegeix), grup }.
 */
function veins(id, elements, vincles) {
  const perId = new Map(elements.map((e) => [e.id, e]))
  const trobats = new Map()
  for (const v of vincles) {
    const socOrigen = v.origen === id
    const altre = perId.get(socOrigen ? v.desti : v.desti === id ? v.origen : null)
    if (!altre || altre.id === id) continue
    const entrePersones = esPersona(perId.get(id)?.tipus) && esPersona(altre.tipus)
    const entreVius = esViu(perId.get(id)?.tipus) && esViu(altre.tipus)
    const t = trobats.get(altre.id) ?? { paraules: [], rol: null }
    const p = llegeixVincle({ tipus: v.tipus, socOrigen, entreVius, genere: altre.atributs.genere })
    if (p && !t.paraules.includes(p)) t.paraules.push(p)
    if (entrePersones) t.rol ??= rolDe(v.tipus, socOrigen)?.id ?? null
    trobats.set(altre.id, t)
  }
  return elements
    .filter((e) => trobats.has(e.id))
    .map((e) => {
      const { paraules, rol } = trobats.get(e.id)
      return { pas: e.id, element: e, vincle: paraules.join(', '), grup: rol ?? (esPersona(e.tipus) ? 'persona' : e.tipus) }
    })
    .sort((a, b) => GRUPS.indexOf(a.grup) - GRUPS.indexOf(b.grup))
}

/**
 * Reparteix els néts de `id` pel fill de qui vénen: [{ fill, membres, dequi, nom }]. `dequi`
 * és "del Pau i la Berta" (l'altre progenitor, només si és el mateix per a tots). Els que
 * no se sap de qui són fills queden junts amb fill null.
 */
function families(id, nets, elements, vincles) {
  const perId = new Map(elements.map((e) => [e.id, e]))
  const pares = paresDe(vincles)
  const grups = new Map()
  for (const v of nets) {
    const seus = [...(pares.get(v.element.id) ?? [])]
    const fill = seus.find((p) => pares.get(p)?.has(id) && perId.has(p)) ?? null
    grups.set(fill, [...(grups.get(fill) ?? []), v])
  }
  return [...grups].map(([fill, membres]) => {
    if (!fill) return { fill, membres }
    const germans = membres.map((v) => v.element)
    const altres = [...pares.get(germans[0].id)].filter((p) => p !== fill && perId.has(p))
    const comuns = altres.filter((p) => germans.every((g) => pares.get(g.id).has(p)))
    const dequi = llista(
      [fill, ...comuns].map((p, i) => {
        const { nom, atributs } = perId.get(p)
        // Com l'anomena ella, sense l'article ("la iaia" → "de la iaia"); si no, el nom de pila
        const seu = atributs.com_lanomena?.trim().replace(/^(la |el |en |na |l['’])/i, '') || nomDePila(nom, germans)
        const de = deNom(seu, atributs.genere)
        // "del Pau i la Berta": el "de" només es diu un cop
        return i ? de.replace(/^del /, 'el ').replace(/^(de |d')/, '') : de
      }),
    )
    const que = paraulaFills(germans)
    return { fill, membres, dequi, nom: `${que.charAt(0).toUpperCase()}${que.slice(1)} ${dequi}` }
  })
}

/**
 * On va cada grup. Sempre al mateix lloc, perquè no calgui tornar-lo a buscar: les
 * generacions de dalt a baix, els germans a l'esquerra i la parella a la dreta. El que no és
 * família va a la franja de sota.
 */
const ZONES = { avi: 'avis', pare: 'pares', germa: 'esquerra', parella: 'dreta', fill: 'fills', net: 'nets' }

/**
 * El que surt al voltant del centre: { pas, element, vincle, zona }; si és un grup,
 * { pas, nom, membres, zona }; si és una pàgina més, { pas, nom, resta, zona }.
 */
export function anell(pas, elements, vincles) {
  const { id, grup } = llegeixPas(pas)
  const centrePersona = esPersona(elements.find((e) => e.id === id)?.tipus)
  return triats(pas, elements, vincles).map(({ zonaDe, ...v }) => {
    // Dins d'un grup, tots junts: a dalt si són d'abans, a baix si no
    if (grup) return { ...v, zona: grup === 'avi' ? 'avis' : 'fills' }
    // D'un lloc, un fet o un saber, les persones just a sota
    if (!centrePersona && zonaDe === 'persona') return { ...v, zona: 'fills' }
    return { ...v, zona: ZONES[zonaDe] ?? 'franja' }
  })
}

function triats(pas, elements, vincles) {
  const { id, grup, familia, pag } = llegeixPas(pas)
  const tots = veins(id, elements, vincles)

  if (grup) {
    // El nom del grup ja diu la relació: no es repeteix a cadascú
    let delGrup = tots.filter((v) => v.grup === grup).map((v) => (esRol(grup) ? { ...v, vincle: '' } : v))
    if (grup === 'net') {
      const fams = families(id, delGrup, elements, vincles)
      if (familia) delGrup = fams.find((f) => f.fill === familia)?.membres ?? []
      else if (fams.length > 1)
        // Els germans, junts. Un nét sol surt directament, dient de qui és
        delGrup = fams.flatMap(({ fill, membres, dequi, nom }) =>
          fill && membres.length > 1
            ? [{ pas: `${id}#net@${fill}`, nom, membres: membres.map((v) => v.element) }]
            : membres.map((v) => ({ ...v, vincle: dequi ?? '' })),
        )
    }
    if (delGrup.length <= MAX_ANELL) return delGrup
    const perPag = MAX_ANELL - 1 // un lloc és per a "Més"
    const fins = pag * perPag
    const resta = delGrup.length - fins
    const surten = delGrup.slice(fins - perPag, fins)
    return resta > 0 ? [...surten, { pas: `${id}#${grup}${familia ? `@${familia}` : ''}#${pag + 1}`, nom: 'Més', resta }] : surten
  }

  const molts = tots.length > MAX_SENSE_GRUPS
  return perGrups(tots).flatMap(({ grup: g, membres }) => {
    // Els pares sempre es veuen; al costat, on hi ha poc espai, no hi caben més de dos germans
    const agrupa = g === 'pare' ? false : g === 'germa' ? membres.length > 2 : molts && membres.length > 1
    // Qui és sol al seu grup (la parella, un amic) surt directament, amb la seva foto
    return agrupa
      ? [{ pas: `${id}#${g}`, nom: nomGrup(g, tots), membres: membres.map((v) => v.element), zonaDe: g }]
      : membres.map((v) => ({ ...v, zonaDe: g }))
  })
}

const FILES_DALT = ['trobats', 'avis', 'pares'] // 'trobats': el que surt en buscar (cerca.js)
const FILES_BAIX = ['fills', 'nets', 'franja']

/**
 * Mides i posicions segons l'amplada: el centre, un lloc per a cada un del `voltant` (en el
 * mateix ordre), l'alçada total i on comença la franja (null si no n'hi ha).
 */
export function disposicio(ample, voltant) {
  const gran = ample > 600
  const node = gran ? 96 : 76
  const caixa = gran ? 150 : Math.floor(ample / 3) - 4
  const costat = gran ? 150 : 94
  const perFila = gran ? Math.min(5, Math.floor(ample / 156)) : 3
  const altFila = node + 78 // la foto i, a sota, fins a tres línies de nom i la relació
  const cx = ample / 2
  const D = gran ? 230 : Math.min(150, ample - 2 * costat - 12)
  const llocs = new Array(voltant.length)
  const de = (zona) => voltant.flatMap((v, i) => (v.zona === zona ? [i] : []))

  let y = 4
  // Una zona en files ben repartides: quatre són 2 + 2, no 3 + 1
  const files = (quins) => {
    const n = Math.ceil(quins.length / perFila)
    for (let f = 0; f < n; f++) {
      const fila = quins.slice(Math.round((f * quins.length) / n), Math.round(((f + 1) * quins.length) / n))
      const pas = Math.min(ample / fila.length, caixa * 1.35)
      fila.forEach((i, k) => (llocs[i] = { x: cx + (k - (fila.length - 1) / 2) * pas, y: y + node / 2, caixa }))
      y += altFila
    }
  }

  FILES_DALT.forEach((z) => files(de(z)))

  const costats = [de('esquerra'), de('dreta')]
  const altCostats = Math.max(...costats.map((c) => c.length)) * altFila
  const altCentre = Math.max(D + 78, altCostats)
  const centre = { x: cx, y: y + Math.max(D / 2, altCostats / 2) + 4, mida: D }
  costats.forEach((quins, c) => {
    const x = gran ? cx + (c ? 1 : -1) * Math.min(cx - costat / 2, D / 2 + 150) : c ? ample - costat / 2 : costat / 2
    quins.forEach((i, k) => (llocs[i] = { x, y: centre.y + (k - (quins.length - 1) / 2) * altFila, caixa: costat }))
  })
  y += altCentre + 14

  let franja = null
  FILES_BAIX.forEach((z) => {
    const quins = de(z)
    if (z === 'franja' && quins.length) {
      franja = y
      y += 14
    }
    files(quins)
  })
  return { node, centre, llocs, alt: y, franja }
}
