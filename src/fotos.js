// Les regles de la pantalla Fotos: què surt a cada filtre i què es pot fer amb les triades.
// Només es poden eliminar les que no han sortit mai a cap element i les amagades
// (la base de dades també ho comprova, 0007).

/** Com s'obre Fotos: mai per les amagades. */
export const INICI = { filtre: 'sense', triades: [] }

/** Canvia de filtre. La tria es buida, per no barrejar mai fotos visibles i amagades. */
export const ambFiltre = (estat, filtre) => (filtre === estat.filtre ? estat : { filtre, triades: [] })

/** Les fotos de cada filtre: visibles sense element, totes les visibles, i amagades. */
export function perFiltre(fotos) {
  const totes = fotos.filter((f) => !f.amagada)
  return { sense: totes.filter((f) => f.elements.length === 0), totes, amagades: fotos.filter((f) => f.amagada) }
}

/** Què es pot fer amb les triades. Les amagades, tornar-les a mostrar o eliminar-les per sempre. */
export function accions(filtre, fotos, triades) {
  if (!triades.length) return []
  if (filtre === 'amagades') return ['mostra', 'eliminaSempre']
  return ['sonDe', esPotEliminar(fotos, triades) ? 'elimina' : 'amaga']
}

export const AVIS_AMAGAR = "Les fotos triades deixaran de sortir. No s'esborren: les trobaràs a «Amagades». D'acord?"

/** Una foto ha sortit en un element si té algun vincle, encara que se n'hagi tret o l'element ja no es vegi. */
export const haSortit = (vincles) => vincles.length > 0

/** Es poden eliminar les triades, sense amagar-les abans? Si n'hi ha una que ha sortit en un element, cap: només es poden amagar. */
export const esPotEliminar = (fotos, triades) =>
  triades.length > 0 && triades.every((id) => fotos.find((f) => f.id === id)?.haSortit === false)

/** Elimina les fotos si es confirma. Retorna si s'ha confirmat. */
export async function eliminaAmbConfirmacio(fotos, confirma, elimina) {
  const pregunta =
    fotos.length === 1
      ? 'Vols eliminar per sempre aquesta foto? No es podrà recuperar.'
      : `Vols eliminar per sempre aquestes ${fotos.length} fotos? No es podran recuperar.`
  const noms = [...new Map(fotos.flatMap((f) => f.elements).map((e) => [e.id, e.nom || 'sense nom'])).values()]
  const de = noms.length ? `\n\n${fotos.length === 1 ? 'És una foto' : 'Són fotos'} de: ${noms.join(', ')}.` : ''
  if (!confirma(pregunta + de)) return false
  await elimina(fotos)
  return true
}

/** La base de dades ha dit que no (codi SQL de 5 caràcters): tornar-ho a provar no serviria de res. */
export const esRebuig = (err) => /^[0-9A-Z]{5}$/.test(err?.code ?? '')

/** Mentre quedi alguna cosa per eliminar, el navegador pregunta abans de tancar. Retorna com deixar-ho. */
export function vigilaTancament(finestra, eliminacio) {
  if (!eliminacio) return () => {}
  const pregunta = (ev) => ev.preventDefault()
  finestra.addEventListener('beforeunload', pregunta)
  return () => finestra.removeEventListener('beforeunload', pregunta)
}
