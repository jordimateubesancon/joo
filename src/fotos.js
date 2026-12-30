// Quines fotos es poden eliminar: només les pujades per error, que no han sortit mai a cap element.
// La base de dades també ho comprova (0006).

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
