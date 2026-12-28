// Com es llegeix un vincle des de cada costat. Entre persones hi ha relacions tipificades:
// es tria una vegada i des de l'altre costat es llegeix la inversa (mare ↔ fill).
import { VINCLE_SENSE_PARAULA } from './text'

/**
 * Què és l'altra persona per a la de la fitxa. `tipus` és el que es desa al vincle; a les que
 * no són simètriques, l'origen és sempre el gran (pare, àvia), i `gran` diu si ho és l'altra.
 * Paraules: [ell, ella, si no se sap]. Grup: el nom de tots junts al graf [en general, si totes són ella].
 */
export const ROLS = [
  { id: 'pare', tipus: 'rel:pares', gran: true, paraules: ['pare', 'mare', 'pare/mare'], grup: ['Pares', 'Mares'] },
  { id: 'fill', tipus: 'rel:pares', gran: false, paraules: ['fill', 'filla', 'fill/a'], grup: ['Fills', 'Filles'] },
  { id: 'avi', tipus: 'rel:avis', gran: true, paraules: ['avi', 'iaia', 'avi/iaia'], grup: ['Avis', 'Iaies'] },
  { id: 'net', tipus: 'rel:avis', gran: false, paraules: ['net', 'neta', 'net/a'], grup: ['Néts', 'Netes'] },
  { id: 'parella', tipus: 'rel:parella', paraules: ['parella', 'parella', 'parella'], grup: ['Parelles', 'Parelles'] },
  { id: 'germa', tipus: 'rel:germans', paraules: ['germà', 'germana', 'germà/ana'], grup: ['Germans', 'Germanes'] },
  { id: 'amic', tipus: 'rel:amics', paraules: ['amic', 'amiga', 'amic/ga'], grup: ['Amics', 'Amigues'] },
]

export const esPersona = (tipus) => tipus === 'persona' || tipus === 'protagonista'

/** Persones i animals: entre ells, una paraula lliure ("la seva gossa") només s'entén des d'un costat. */
export const esViu = (tipus) => esPersona(tipus) || tipus === 'animal'

/** La paraula d'un rol segons el gènere ('ell', 'ella' o res) de qui el té. */
export const paraulaRol = (rol, genere) => rol.paraules[genere === 'ell' ? 0 : genere === 'ella' ? 1 : 2]

/** El rol de l'altra persona, o undefined si el vincle no és tipificat. socOrigen: el vincle surt d'aquí. */
export const rolDe = (tipus, socOrigen) =>
  ROLS.find((r) => r.tipus === tipus && (r.gran === undefined || r.gran !== socOrigen))

/** El que s'ha de desar perquè `altre` tingui aquest rol per a `id`. */
export function vincleDeRol(rol, id, altre) {
  return rol.gran ? { origen: altre, desti: id, tipus: rol.tipus } : { origen: id, desti: altre, tipus: rol.tipus }
}

/**
 * Com es llegeix un vincle des d'un costat, o null si no hi ha res a dir.
 * Una paraula lliure entre persones o animals ("la sogra") només es llegeix des d'on s'ha escrit:
 * des de l'altre costat voldria dir el contrari.
 */
export function llegeixVincle({ tipus, socOrigen, entreVius, genere }) {
  if (tipus === VINCLE_SENSE_PARAULA) return null
  if (tipus === 'on') return socOrigen ? 'on' : 'aquí'
  const rol = rolDe(tipus, socOrigen)
  if (rol) return paraulaRol(rol, genere)
  return entreVius && !socOrigen ? null : tipus
}
