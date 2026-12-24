// Textos petits compartits entre pantalles.

/** "1 foto", "3 fotos", "sense fotos". */
export function nFotos(n) {
  if (!n) return 'sense fotos'
  return n === 1 ? '1 foto' : `${n} fotos`
}

/** Tipus d'element que es poden crear, amb el nom en singular i en plural (filtres). */
export const TIPUS = [
  { id: 'persona', u: 'Persona', pl: 'Persones' },
  { id: 'etapa', u: 'Etapa', pl: 'Etapes' },
  { id: 'lloc', u: 'Lloc', pl: 'Llocs' },
  { id: 'fet', u: 'Fet', pl: 'Fets' },
  { id: 'saber', u: 'Saber', pl: 'Sabers' },
]

/** Nom del tipus en singular. La protagonista compta com a persona. */
export function nomTipus(tipus) {
  return TIPUS.find((t) => t.id === tipus)?.u ?? (tipus === 'protagonista' ? 'Persona' : tipus)
}

/**
 * Text per comparar al cercador: sense accents, majúscules ni signes.
 * "Ca l'Enric" → "ca l enric"; "Orlú" → "orlu".
 */
export function normalitza(text) {
  return (text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** "Jordi", o "algú" si el membre encara no té nom (0004). */
export function qui(jo, autor) {
  if (!autor) return 'algú'
  return jo.noms?.[autor] || (autor === jo.usuari ? 'tu' : 'algú')
}

/** "24 de des. 2026" */
export function dia(moment) {
  return new Date(moment).toLocaleDateString('ca', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Tipus de vincle per defecte quan no s'hi posa cap paraula (no es mostra). */
export const VINCLE_SENSE_PARAULA = 'connectat'
