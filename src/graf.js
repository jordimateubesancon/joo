// Càlculs de la vista graf, sense React: qui surt al voltant del centre i on es posa.
import { deNom, llista, nomDePila, paraulaFills, paresDe } from './familia'
import { ROLS, esPersona, esViu, llegeixVincle, paraulaRol, rolDe } from './relacions'
import { TIPUS } from './text'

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
  if (!grup) return elements.find((e) => e.id === id)?.nom || '(sense nom)'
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
 * és "del Joan i la Teresa" (l'altre progenitor, només si és el mateix per a tots). Els que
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
        const de = deNom(nomDePila(nom, germans), atributs.genere)
        // "del Joan i la Teresa": el "de" només es diu un cop
        return i ? de.replace(/^del /, 'el ').replace(/^(de |d')/, '') : de
      }),
    )
    const que = paraulaFills(germans)
    return { fill, membres, dequi, nom: `${que.charAt(0).toUpperCase()}${que.slice(1)} ${dequi}` }
  })
}

/**
 * El que surt al voltant del centre: { pas, element, vincle }; si és un grup,
 * { pas, nom, membres }; si és una pàgina més, { pas, nom, resta }.
 */
export function anell(pas, elements, vincles) {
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

  if (tots.length <= MAX_SENSE_GRUPS) return tots
  return perGrups(tots).flatMap(({ grup: g, membres }) => {
    // Qui és sol al seu grup (la parella, un amic) surt directament, amb la seva foto
    return membres.length > 1 ? [{ pas: `${id}#${g}`, nom: nomGrup(g, tots), membres: membres.map((v) => v.element) }] : membres
  })
}

/**
 * Mides i posicions per a n nodes al voltant del centre. Es reparteixen per longitud
 * d'arc, no per angle: en una el·lipse estreta (mòbil) quedarien amuntegats.
 */
export function disposicio(ample, alt, n) {
  const gran = ample > 600
  const node = gran ? (n > 6 ? 80 : 100) : n > 8 ? 56 : n > 6 ? 66 : 76
  const caixa = gran ? 116 : 84
  const cx = ample / 2
  const cy = (alt - 40) / 2 // 40: el nom, a sota de la foto
  const rx = Math.max(0, Math.min(cx - caixa / 2 - 2, 390))
  const ry = Math.max(0, cy - node / 2 - 4)

  const punts = []
  let llarg = 0
  for (let i = 0; i <= 720; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 360
    const p = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
    if (i) llarg += Math.hypot(p.x - punts[i - 1].x, p.y - punts[i - 1].y)
    punts.push({ ...p, llarg })
  }
  return {
    gran,
    node,
    caixa,
    centre: { x: cx, y: cy - 8, mida: Math.min(ample * 0.44, alt * 0.4, 260) },
    llocs: Array.from({ length: n }, (_, i) => punts.find((p) => p.llarg >= (llarg * i) / n)),
  }
}
