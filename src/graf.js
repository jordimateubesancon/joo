// Càlculs de la vista graf, sense React: qui surt al voltant del centre i on es posa.
import { esPersona, llegeixVincle } from './relacions'
import { TIPUS } from './text'

/** Amb més connexions que aquestes, s'agrupen per tipus. */
export const MAX_ANELL = 12

/** El tipus per agrupar: la protagonista compta com a persona. */
const grupDe = (e) => (e.tipus === 'protagonista' ? 'persona' : e.tipus)

/**
 * Un pas del camí és el text "id" (un element al centre), "id#tipus" (un grup dels seus
 * connectats) o "id#tipus#2" (la segona pàgina d'un grup molt gran).
 */
export function llegeixPas(pas) {
  const [id, grup = null, pag = '1'] = pas.split('#')
  return { id, grup, pag: Number(pag) }
}

export function nomPas(pas, perId) {
  const { id, grup, pag } = llegeixPas(pas)
  if (!grup) return perId.get(id)?.nom || '(sense nom)'
  const pl = TIPUS.find((t) => t.id === grup).pl
  return pag > 1 ? `${pl} (${pag})` : pl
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

/** Elements connectats amb `id`, en l'ordre d'`elements`, cadascun una sola vegada. */
function veins(id, elements, vincles) {
  const perId = new Map(elements.map((e) => [e.id, e]))
  const paraules = new Map()
  for (const v of vincles) {
    const altre = v.origen === id ? v.desti : v.desti === id ? v.origen : null
    if (altre === id || !perId.has(altre)) continue
    const p = llegeixVincle({
      tipus: v.tipus,
      socOrigen: v.origen === id,
      entrePersones: esPersona(perId.get(id)?.tipus) && esPersona(perId.get(altre).tipus),
      genere: perId.get(altre).atributs.genere,
    })
    const ja = paraules.get(altre) ?? []
    paraules.set(altre, p && !ja.includes(p) ? [...ja, p] : ja)
  }
  return elements.filter((e) => paraules.has(e.id)).map((e) => ({ pas: e.id, element: e, vincle: paraules.get(e.id).join(', ') }))
}

/**
 * El que surt al voltant del centre: { pas, element, vincle } o, si és un grup o una
 * pàgina més, { pas, nom, compta }.
 */
export function anell(pas, elements, vincles) {
  const { id, grup, pag } = llegeixPas(pas)
  const tots = veins(id, elements, vincles)

  if (grup) {
    const delGrup = tots.filter((v) => grupDe(v.element) === grup)
    if (delGrup.length <= MAX_ANELL) return delGrup
    const perPag = MAX_ANELL - 1 // un lloc és per a "Més"
    const fins = pag * perPag
    const resta = delGrup.length - fins
    const surten = delGrup.slice(fins - perPag, fins)
    return resta > 0 ? [...surten, { pas: `${id}#${grup}#${pag + 1}`, nom: 'Més', compta: resta }] : surten
  }

  if (tots.length <= MAX_ANELL) return tots
  return TIPUS.flatMap((t) => {
    const delTipus = tots.filter((v) => grupDe(v.element) === t.id)
    return delTipus.length > 1 ? [{ pas: `${id}#${t.id}`, nom: t.pl, compta: delTipus.length }] : delTipus
  })
}

/**
 * Mides i posicions per a n nodes al voltant del centre. Es reparteixen per longitud
 * d'arc, no per angle: en una el·lipse estreta (mòbil) quedarien amuntegats.
 */
export function disposicio(ample, alt, n) {
  const gran = ample > 600
  const node = gran ? 80 : n > 8 ? 56 : 66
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
