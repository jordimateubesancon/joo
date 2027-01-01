// Càlculs de l'Inici, sense React: els sis tipus i què s'hi troba.
import { TIPUS, ordena } from './text'

// L'ordre és el lloc on surten, sempre el mateix: tres a dalt de la protagonista i tres a baix
const A_DALT = ['persona', 'animal', 'etapa']
const A_BAIX = ['lloc', 'fet', 'saber']

/** Els elements d'un tipus que es poden mirar amb ella. */
export const deTipus = (elements, tipus) =>
  elements.filter((e) => e.tipus === tipus && !e.atributs.no_graf).sort(ordena)

/** Els elements que es troben estirant el fil des de la protagonista, només pels que surten al graf. */
function alGraf(elements, vincles) {
  const perVisitar = new Set(elements.filter((e) => e.tipus === 'protagonista' || !e.atributs.no_graf).map((e) => e.id))
  const veins = new Map()
  for (const { origen, desti } of vincles) {
    if (!perVisitar.has(origen) || !perVisitar.has(desti)) continue
    veins.set(origen, [...(veins.get(origen) ?? []), desti])
    veins.set(desti, [...(veins.get(desti) ?? []), origen])
  }
  // Un Set es pot allargar mentre es recorre
  const trobats = new Set(elements.filter((e) => e.tipus === 'protagonista').map((e) => e.id))
  for (const id of trobats) for (const v of veins.get(id) ?? []) trobats.add(v)
  return trobats
}

/**
 * Els sis grups: { id, nom, membres, zona }. «Persones» obre el graf, i per això només hi
 * compten les que s'hi troben. `vincles`: els dits i els deduïts.
 */
export function grupsInici(elements, vincles) {
  const trobats = alGraf(elements, vincles)
  return [...A_DALT, ...A_BAIX].map((id) => {
    const membres = deTipus(elements, id)
    return {
      id,
      nom: TIPUS.find((t) => t.id === id).pl,
      membres: id === 'persona' ? membres.filter((e) => trobats.has(e.id)) : membres,
      zona: A_DALT.includes(id) ? 'pares' : 'fills', // les files de dalt i de baix de `disposicio`
    }
  })
}
