// Càlculs de l'Inici, sense React: els sis tipus i què s'hi troba.
import { TIPUS, ordena } from './text'

// Com les busques del rellotge, començant per dalt a l'esquerra: cadascun sempre al mateix lloc
const PETALS = ['persona', 'animal', 'etapa', 'saber', 'fet', 'lloc']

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
 * Els sis grups: { id, nom, membres }. «Persones» obre el graf, i per això només hi compten les
 * que s'hi troben. `vincles`: els dits i els deduïts. Amb una `cerca` (`relacionats`), només el que
 * hi té relació; llavors el graf també ensenya les persones sense connectar.
 */
export function grupsInici(elements, vincles, cerca = null) {
  const trobats = cerca ? cerca.surten : alGraf(elements, vincles)
  return PETALS.map((id) => ({
    id,
    nom: TIPUS.find((t) => t.id === id).pl,
    membres: deTipus(elements, id).filter((e) => (cerca || id === 'persona' ? trobats.has(e.id) : true)),
  }))
}

/**
 * On va cada grup: en cercle al voltant del centre, ovalat al mòbil perquè hi càpiga. `alt`:
 * l'alçada total.
 */
export function petals(ample) {
  const gran = ample > 600
  const node = gran ? 96 : 76
  const caixa = gran ? 150 : Math.floor(ample / 3) - 4
  const D = gran ? 230 : Math.min(140, Math.round(ample * 0.37))
  const TEXT = 48 // el nom i el número, sota la foto
  // El de dalt i el de baix no toquen el centre; els dels costats no surten de la pantalla
  const y = D / 2 + node / 2 + TEXT + 10
  const x = Math.min(ample / 2 - caixa / 2 - 2, 260) / Math.cos(Math.PI / 6)
  const centre = { x: ample / 2, y: y + node / 2 + 4, mida: D }
  const llocs = PETALS.map((_, i) => {
    const angle = ((210 + 60 * i) * Math.PI) / 180
    return { x: centre.x + x * Math.cos(angle), y: centre.y + y * Math.sin(angle), caixa }
  })
  return { node, centre, llocs, radis: { x, y }, alt: centre.y + y + node / 2 + TEXT }
}
