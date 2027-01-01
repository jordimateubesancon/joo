// La cerca dins del graf, sense React: què queda quan es busca un text.
import { MAX_ANELL } from './graf'
import { compacte } from './text'

/** L'element es diu així, o ella l'anomena així. */
export const esDiu = (e, text) => {
  const q = compacte(text)
  return compacte(e.nom).includes(q) || compacte(e.atributs.com_lanomena).includes(q)
}

/**
 * Què queda en buscar `text`: { coincidents: els ids dels que es diuen així, surten: aquests i els
 * que hi estan connectats directament }. Sense text, null: no es filtra res. El que no surt al
 * graf no es troba: aquesta cerca es mira amb ella.
 */
export function relacionats(text, elements, vincles) {
  if (!compacte(text)) return null
  const visibles = elements.filter((e) => e.tipus === 'protagonista' || !e.atributs.no_graf)
  const ids = new Set(visibles.map((e) => e.id))
  const coincidents = visibles.filter((e) => esDiu(e, text)).map((e) => e.id)
  const buscats = new Set(coincidents)
  const surten = new Set(coincidents)
  for (const { origen, desti } of vincles) {
    if (buscats.has(origen) && ids.has(desti)) surten.add(desti)
    if (buscats.has(desti) && ids.has(origen)) surten.add(origen)
  }
  return { coincidents, surten }
}

/**
 * El voltant del centre (`anell`) amb una cerca. Els que no hi tenen relació queden amb `fora`: no
 * es veuen, però guarden el lloc perquè els altres no es moguin. El que s'ha trobat i no hi era
 * s'afegeix a la zona de dalt, fins a MAX_ANELL; `falten`, els que no hi caben.
 */
export function cercaAnell(voltant, cerca, elements, idCentre) {
  if (!cerca) return { voltant, falten: 0 }
  const { coincidents, surten } = cerca
  const jaHiSon = new Set([idCentre])
  const queden = voltant.map((v) => {
    const seus = (v.membres ?? (v.element ? [v.element] : [])).filter((e) => surten.has(e.id))
    seus.forEach((e) => jaHiSon.add(e.id))
    if (!seus.length) return { ...v, fora: true }
    return v.membres ? { ...v, membres: seus } : v
  })
  // La protagonista no cal: sempre és la primera del camí
  const nous = elements.filter((e) => surten.has(e.id) && !jaHiSon.has(e.id) && e.tipus !== 'protagonista')
  const buscats = new Set(coincidents)
  const ordenats = [...nous.filter((e) => buscats.has(e.id)), ...nous.filter((e) => !buscats.has(e.id))]
  return {
    voltant: [
      ...queden,
      ...ordenats.slice(0, MAX_ANELL).map((e) => ({ pas: e.id, element: e, vincle: '', zona: 'trobats' })),
    ],
    falten: Math.max(0, ordenats.length - MAX_ANELL),
  }
}
