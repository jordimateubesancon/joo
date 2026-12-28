// Què surt a la vista d'un element, sense React: les persones i la resta, en l'ordre del graf.
import { MAX_SENSE_GRUPS, esRol, nomGrup, perGrups } from './graf'
import { ROLS, esPersona, esViu, llegeixVincle, paraulaRol, rolDe } from './relacions'

/**
 * Els connectats d'un element, cadascun una sola vegada: { element, paraula, grup }. Els que
 * tenen "No surt al graf" tampoc surten aquí: també és una pantalla que mira ella.
 */
function llegibles(element, connectats) {
  const trobats = new Map()
  for (const c of connectats) {
    if (c.atributs?.no_graf || c.id === element.id) continue
    const socOrigen = c.sentit === 'surt'
    const entrePersones = esPersona(element.tipus) && esPersona(c.tipusElement)
    const entreVius = esViu(element.tipus) && esViu(c.tipusElement)
    const rol = entrePersones ? (rolDe(c.tipus, socOrigen)?.id ?? c.rolDeduit ?? null) : null
    let paraula = llegeixVincle({ tipus: c.tipus, socOrigen, entreVius, genere: c.atributs?.genere })
    if (!paraula && rol) paraula = paraulaRol(ROLS.find((r) => r.id === rol), c.atributs?.genere)
    if (c.tipus === 'on') paraula = null // "aquí" no diu res a qui ja mira el lloc
    const t = trobats.get(c.id) ?? { element: c, paraules: [], rol: null }
    if (paraula && !t.paraules.includes(paraula)) t.paraules.push(paraula)
    t.rol ??= rol
    trobats.set(c.id, t)
  }
  return [...trobats.values()].map(({ element: e, paraules, rol }) => ({
    element: e,
    paraula: paraules.join(', '),
    grup: rol ?? (esPersona(e.tipusElement) ? 'persona' : e.tipusElement),
  }))
}

const protaDavant = (a, b) => (b.element.tipusElement === 'protagonista') - (a.element.tipusElement === 'protagonista')

/**
 * { persones: [{ titol, membres }], altres }. La protagonista sempre va la primera. Si hi ha
 * moltes persones, van per grups com al graf (Fills, Néts…) i el títol ja diu la relació.
 */
export function seccions(element, connectats) {
  const ordenats = perGrups(llegibles(element, connectats)).flatMap((g) => g.membres)
  const altres = ordenats.filter((m) => !esPersona(m.element.tipusElement))
  const gent = ordenats.filter((m) => esPersona(m.element.tipusElement)).sort(protaDavant)
  if (!gent.length) return { persones: [], altres }

  if (gent.length > MAX_SENSE_GRUPS && gent.some((m) => esRol(m.grup))) {
    const persones = perGrups(gent)
      .map(({ grup, membres }) => ({
        titol: nomGrup(grup, gent),
        membres: membres.map((m) => (esRol(grup) ? { ...m, paraula: '' } : m)),
      }))
      .sort((a, b) => protaDavant(a.membres[0], b.membres[0]))
    return { persones, altres }
  }

  // "Qui hi era", només si no hi ha ningú connectat al fet per una altra cosa
  if (element.tipus === 'fet' && gent.every((m) => !m.paraula || m.paraula === 'hi era'))
    return { persones: [{ titol: 'Qui hi era', membres: gent.map((m) => ({ ...m, paraula: '' })) }], altres }
  const familia = gent.every((m) => esRol(m.grup) && m.grup !== 'amic')
  return { persones: [{ titol: familia ? 'Família' : 'Persones', membres: gent }], altres }
}

/** Entre cometes, si no n'hi ha ja. */
export const entreCometes = (text) => (/^[«"“]/.test(text.trim()) ? text.trim() : `«${text.trim()}»`)
