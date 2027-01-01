// Textos petits compartits entre pantalles.

/** "1 foto", "3 fotos", "sense fotos". */
export function nFotos(n) {
  if (!n) return 'sense fotos'
  return n === 1 ? '1 foto' : `${n} fotos`
}

/** Tipus d'element que es poden crear, amb el nom en singular i en plural (filtres). */
export const TIPUS = [
  { id: 'persona', u: 'Persona', pl: 'Persones' },
  { id: 'animal', u: 'Animal', pl: 'Animals' },
  { id: 'etapa', u: 'Etapa', pl: 'Etapes' },
  { id: 'lloc', u: 'Lloc', pl: 'Llocs' },
  { id: 'fet', u: 'Moment', pl: 'Moments' },
  { id: 'saber', u: 'Saber', pl: 'Sabers' },
]

/** Nom del tipus en singular. La protagonista compta com a persona. */
export function nomTipus(tipus) {
  return TIPUS.find((t) => t.id === tipus)?.u ?? (tipus === 'protagonista' ? 'Persona' : tipus)
}

/**
 * Text per comparar al cercador: sense accents, majúscules ni signes.
 * "Ca l'Arnau" → "ca l arnau"; "Besalú" → "besalu".
 */
export function normalitza(text) {
  return (text ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Per comparar també sense espais: "cal arnau" troba "Ca l'Arnau". */
export const compacte = (text) => normalitza(text).replace(/ /g, '')

/** Etapes per ordre de vida (les que no en tenen, al final); la resta, per nom. */
export function ordena(a, b) {
  if (a.tipus === 'etapa' && b.tipus === 'etapa') {
    const oa = a.atributs.ordre ?? Infinity
    const ob = b.atributs.ordre ?? Infinity
    if (oa !== ob) return oa - ob
  }
  return (a.nom ?? '').localeCompare(b.nom ?? '', 'ca')
}

/** El nom que es veu al graf: com l'anomena ella i, si no se sap, el nom. */
export const nomGraf = (e) => e.atributs?.com_lanomena?.trim() || e.nom || '(sense nom)'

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

/**
 * El tipus d'un vincle a partir de la paraula escrita. 'mostra' (fotos) i 'on' (lloc) els fa
 * servir l'app: si algú els escriu, es desen amb majúscula perquè no s'hi confonguin.
 */
export function tipusVincle(paraula) {
  const p = paraula?.trim()
  if (!p) return VINCLE_SENSE_PARAULA
  return ['mostra', 'on'].includes(p) ? p[0].toUpperCase() + p.slice(1) : p
}

/** Data d'una foto: "10 d'ag. 2013". data_foto ve sense zona ("2013-08-10T13:45:00"). */
export function diaFoto(dataFoto) {
  return new Date(dataFoto).toLocaleDateString('ca', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Anys de les fotos que en tenen: "2013", "2013–2015", o null. Per proposar el Quan. */
export function anysFotos(fotos) {
  const anys = fotos.filter((f) => f.data_foto).map((f) => Number(f.data_foto.slice(0, 4)))
  if (!anys.length) return null
  const [a, b] = [Math.min(...anys), Math.max(...anys)]
  return a === b ? String(a) : `${a}–${b}`
}
