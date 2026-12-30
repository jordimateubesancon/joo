// Les regles de la pantalla Fotos: què surt a cada filtre i què es pot fer amb les triades.
// Només es poden eliminar les pujades per error, que no han sortit mai a cap element
// (la base de dades també ho comprova, 0006).

/** Com s'obre Fotos: mai per les amagades. */
export const INICI = { filtre: 'sense', triades: [] }

/** Canvia de filtre. La tria es buida, per no barrejar mai fotos visibles i amagades. */
export const ambFiltre = (estat, filtre) => (filtre === estat.filtre ? estat : { filtre, triades: [] })

/** Les fotos de cada filtre: visibles sense element, totes les visibles, i amagades. */
export function perFiltre(fotos) {
  const totes = fotos.filter((f) => !f.amagada)
  return { sense: totes.filter((f) => f.elements.length === 0), totes, amagades: fotos.filter((f) => f.amagada) }
}

/** Què es pot fer amb les triades. Les amagades, només tornar-les a mostrar. */
export function accions(filtre, fotos, triades) {
  if (!triades.length) return []
  if (filtre === 'amagades') return ['mostra']
  return ['sonDe', esPotEliminar(fotos, triades) ? 'elimina' : 'amaga']
}

export const AVIS_AMAGAR = "Les fotos triades deixaran de sortir. No s'esborren: les trobaràs a «Amagades». D'acord?"

/** Una foto ha sortit en un element si té algun vincle, encara que se n'hagi tret o l'element ja no es vegi. */
export const haSortit = (vincles) => vincles.length > 0

/** Es poden eliminar les triades? Si n'hi ha una que ha sortit en un element, cap: només es poden amagar. */
export const esPotEliminar = (fotos, triades) =>
  triades.length > 0 && triades.every((id) => fotos.find((f) => f.id === id)?.haSortit === false)

/** Elimina les fotos si es confirma. Retorna si s'ha fet. */
export async function eliminaAmbConfirmacio(ids, confirma, elimina) {
  const pregunta =
    ids.length === 1
      ? 'Vols eliminar aquesta foto? No es podrà recuperar.'
      : `Vols eliminar aquestes ${ids.length} fotos? No es podran recuperar.`
  if (!confirma(pregunta)) return false
  await elimina(ids)
  return true
}
