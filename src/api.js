// Totes les lectures i escriptures a Supabase, en un sol lloc.
import exifr from 'exifr/dist/lite.esm.mjs'
import { supabase } from './supabase'
import { dedueix, deduitsDe, faltaProgenitor } from './familia'
import { haSortit } from './fotos'
import { esPosicio } from './mapa'
import { ROLS, esPersona, vincleDeRol } from './relacions'
import { VINCLE_SENSE_PARAULA, tipusVincle } from './text'

const BUCKET = 'mitjans'

/**
 * Identificador únic. crypto.randomUUID només existeix amb https o localhost; al mòbil, en
 * proves per la xarxa local (http://192.168…), es fa amb getRandomValues, que sempre hi és.
 */
function nouId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40 // versió 4
  b[8] = (b[8] & 0x3f) | 0x80 // variant
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

function comprova({ data, error }) {
  if (error) throw error
  return data
}

// ─── "jo" ──────────────────────────────────────────────────────────────────

/** El primer "jo" de l'usuari (prototip 1: n'hi ha un). */
export async function carregaJo() {
  const fila = comprova(
    await supabase.from('membres').select('rols, jo(id, nom)').limit(1).maybeSingle(),
  )
  if (!fila) return null
  // Noms dels membres, per dir qui ha escrit cada nota (0004)
  const membres = comprova(await supabase.from('membres').select('usuari, nom').eq('jo', fila.jo.id))
  const { data } = await supabase.auth.getUser()
  return {
    ...fila.jo,
    rols: fila.rols,
    usuari: data.user?.id,
    noms: Object.fromEntries(membres.map((m) => [m.usuari, m.nom])),
  }
}

// ─── Fitxers i URL signades ────────────────────────────────────────────────

const urlsCache = new Map()

/** URL signades (6 h) per a una llista de rutes, amb memòria cau. */
export async function urls(rutes) {
  const falten = [...new Set(rutes.filter((r) => r && !urlsCache.has(r)))]
  if (falten.length) {
    const signades = comprova(
      await supabase.storage.from(BUCKET).createSignedUrls(falten, 60 * 60 * 6),
    )
    signades.forEach((s) => s.signedUrl && urlsCache.set(s.path, s.signedUrl))
  }
  return rutes.map((r) => urlsCache.get(r))
}

/** Redimensiona una imatge al navegador i la torna com a JPEG. */
async function redimensiona(fitxer, max) {
  const bmp = await createImageBitmap(fitxer) // respecta l'orientació EXIF
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * escala)
  canvas.height = Math.round(bmp.height * escala)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close?.()
  return new Promise((ok, ko) =>
    canvas.toBlob((b) => (b ? ok(b) : ko(new Error('No s\'ha pogut convertir la imatge'))), 'image/jpeg', 0.85),
  )
}

/** "2013-08-10T13:45:00": l'hora de la càmera, sense zona (com la desa la foto). */
function horaLocal(d) {
  const z = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`
}

/**
 * Data i GPS de la foto original, si n'hi ha (EXIF). S'han de llegir abans de redimensionar:
 * el canvas les perd. ⚖️ Al navegador, sense servei extern. Si falla, la foto es puja igual.
 */
async function metadades(fitxer) {
  try {
    const m = await exifr.parse(fitxer, { tiff: true, exif: true, gps: true, interop: false, ifd1: false })
    const data = m?.DateTimeOriginal ?? m?.CreateDate
    return {
      data_foto: data instanceof Date && !isNaN(data) ? horaLocal(data) : null,
      lat: Number.isFinite(m?.latitude) ? m.latitude : null,
      lon: Number.isFinite(m?.longitude) ? m.longitude : null,
    }
  } catch (err) {
    console.warn('No s\'han pogut llegir les metadades', err)
    return {}
  }
}

/** Puja una foto: gran (~2000 px) + miniatura (~400 px) + fila a fitxers + node 'mitja'. Retorna l'id del node. */
export async function pujaFoto(joId, fitxer) {
  const id = nouId()
  const [meta, gran, petita] = await Promise.all([
    metadades(fitxer),
    redimensiona(fitxer, 2000),
    redimensiona(fitxer, 400),
  ])
  const ruta = `${joId}/${id}.jpg`
  const miniatura = `${joId}/${id}_min.jpg`
  const opcions = { contentType: 'image/jpeg', upsert: false }

  comprova(await supabase.storage.from(BUCKET).upload(ruta, gran, opcions))
  comprova(await supabase.storage.from(BUCKET).upload(miniatura, petita, opcions))

  const f = comprova(
    await supabase
      .from('fitxers')
      .insert({ id, jo: joId, ruta, miniatura, tipus: 'foto', mida: gran.size, ...meta })
      .select('id')
      .single(),
  )
  return comprova(
    await supabase.from('nodes').insert({ jo: joId, tipus: 'mitja', fitxer: f.id }).select('id').single(),
  ).id
}

// ─── Elements (prototip 2) ─────────────────────────────────────────────────

/**
 * Tots els elements visibles del joO (no les fotos), cadascun amb la miniatura de la
 * seva primera foto (`foto` n'és la ruta gran). ⚖️ Es carreguen tots i el cercador filtra al navegador.
 */
export async function carregaElements(joId) {
  const files = comprova(
    await supabase
      .from('nodes')
      .select(
        'id, nom, tipus, atributs, ' +
          'vincles!vincles_desti_fkey(tipus, atributs, amagat, foto:nodes!vincles_origen_fkey(amagat, fitxers(ruta, miniatura)))',
      )
      .eq('jo', joId)
      .neq('tipus', 'mitja')
      .eq('amagat', false),
  )
  const elements = files.map(({ vincles, ...e }) => {
    const fotos = vincles
      .filter((v) => v.tipus === 'mostra' && !v.amagat && v.foto && !v.foto.amagat && v.foto.fitxers)
      .sort((a, b) => (a.atributs.ordre ?? 0) - (b.atributs.ordre ?? 0))
    return { ...e, nFotos: fotos.length, miniatura: fotos[0]?.foto.fitxers.miniatura ?? null, foto: fotos[0]?.foto.fitxers.ruta ?? null }
  })
  const mins = await urls(elements.map((e) => e.miniatura))
  return elements.map((e, i) => ({ ...e, urlMin: mins[i] ?? null }))
}

/** Tots els vincles visibles entre elements del joO (no els de les fotos), per a la vista graf. */
export async function carregaVincles(joId) {
  return comprova(
    await supabase
      .from('vincles')
      .select('origen, desti, tipus')
      .eq('jo', joId)
      .neq('tipus', 'mostra')
      .eq('amagat', false),
  )
}

/** Tot el que cal per mirar el graf i buscar-hi: els elements i els vincles, dits i deduïts. */
export async function carregaGraf(joId) {
  const [elements, vincles] = await Promise.all([carregaElements(joId), carregaVincles(joId)])
  return { elements, vincles: [...vincles, ...dedueix(vincles)] }
}

/** Els vincles de família del joO: els que s'han dit, no els que se'n dedueixen. */
async function carregaFamilia(joId) {
  return comprova(
    await supabase
      .from('vincles')
      .select('origen, desti, tipus')
      .eq('jo', joId)
      .in('tipus', [...new Set(ROLS.map((r) => r.tipus))])
      .eq('amagat', false),
  )
}

const persones = async (ids) =>
  ids.length
    ? comprova(await supabase.from('nodes').select('id, nom, tipus, atributs').in('id', ids).eq('amagat', false))
    : []

/**
 * Afegeix als connectats d'una persona els germans, avis i néts que es dedueixen (deduit:
 * true). Si ja hi estava connectada sense dir què és, s'hi apunta com a rolDeduit.
 */
async function ambDeduits(node, connectats) {
  if (!esPersona(node.tipus)) return connectats
  const rols = deduitsDe(node.id, await carregaFamilia(node.jo))
  const marcats = connectats.map((c) => (rols.has(c.id) ? { ...c, rolDeduit: rols.get(c.id) } : c))
  const nous = await persones([...rols.keys()].filter((id) => !connectats.some((c) => c.id === id)))
  return [
    ...marcats,
    ...nous.map((p) => {
      const { tipus, origen } = vincleDeRol(ROLS.find((r) => r.id === rols.get(p.id)), node.id, p.id)
      const sentit = origen === node.id ? 'surt' : 'entra'
      return { ...p, tipusElement: p.tipus, vincle: `deduit:${p.id}`, tipus, sentit, deduit: true }
    }),
  ]
}

/** Els fills a qui potser falta un progenitor, un cop connectats `a` i `b`: [{ pare, fills }]. */
export async function preguntesFamilia(joId, a, b) {
  const preguntes = faltaProgenitor(a, b, await carregaFamilia(joId))
  const perId = new Map((await persones(preguntes.flatMap((p) => [p.pare, ...p.fills]))).map((p) => [p.id, p]))
  return preguntes
    .map((p) => ({ pare: perId.get(p.pare), fills: p.fills.map((f) => perId.get(f)).filter(Boolean) }))
    .filter((p) => p.pare && p.fills.length)
}

/**
 * Elimina un element: deixa de sortir a tot arreu, amb les seves connexions i pendents. A la
 * base de dades s'amaga, no s'esborra. Les fotos se'n desenganxen i es queden a "Fotos"; les
 * notes que també són d'un altre element es continuen veient allà. L'element, al final: si
 * alguna cosa falla abans, encara hi és i es pot tornar a provar.
 */
export async function eliminaElement(id) {
  comprova(await supabase.from('vincles').update({ amagat: true }).or(`origen.eq.${id},desti.eq.${id}`))
  comprova(await supabase.from('pendents').update({ amagat: true }).eq('node', id))
  comprova(await supabase.from('nodes').update({ amagat: true }).eq('id', id))
}

/** Diu que `pare` és el pare o la mare de `fill`. Si ja estaven connectats sense dir què són, s'aprofita. */
export async function posaPare(joId, pare, fill) {
  const [vincle] = comprova(
    await supabase
      .from('vincles')
      .select('id')
      .eq('jo', joId)
      .eq('tipus', VINCLE_SENSE_PARAULA)
      .eq('amagat', false)
      .in('origen', [pare, fill])
      .in('desti', [pare, fill]),
  )
  if (vincle) await canviaVincle(vincle.id, { origen: pare, desti: fill, tipus: 'rel:pares' })
  else await connecta(joId, pare, fill, 'rel:pares')
}

/** Crea un element (nom + tipus) i en retorna l'id. */
export async function creaElement(joId, { nom, tipus, atributs = {} }) {
  return comprova(
    await supabase.from('nodes').insert({ jo: joId, nom, tipus, atributs }).select('id').single(),
  ).id
}

// ─── Fitxa d'un element ────────────────────────────────────────────────────

// Vincles que no són "connectats": les fotos ('mostra') i el lloc ('on', es mostra a part)
const NO_CONNECTATS = ['mostra', 'on']

/**
 * Un element amb les seves fotos (en ordre), el seu lloc i els elements connectats
 * en totes dues direccions.
 */
export async function carregaFitxa(id) {
  const node = comprova(
    await supabase.from('nodes').select('id, jo, nom, tipus, atributs').eq('id', id).single(),
  )
  const [entrants, sortints] = await Promise.all([
    supabase
      .from('vincles')
      .select('id, tipus, atributs, altre:nodes!vincles_origen_fkey(id, nom, tipus, atributs, amagat, fitxers(ruta, miniatura, data_foto, lat, lon))')
      .eq('desti', id)
      .eq('amagat', false),
    supabase
      .from('vincles')
      .select('id, tipus, atributs, altre:nodes!vincles_desti_fkey(id, nom, tipus, atributs, amagat)')
      .eq('origen', id)
      .eq('amagat', false),
  ]).then((r) => r.map(comprova))

  const visibles = (vs) => vs.filter((v) => v.altre && !v.altre.amagat)

  const fotos = visibles(entrants)
    .filter((v) => v.tipus === 'mostra' && v.altre.fitxers)
    .sort((a, b) => (a.atributs.ordre ?? 0) - (b.atributs.ordre ?? 0))
    .map((v) => ({ vincle: v.id, id: v.altre.id, ordre: v.atributs.ordre ?? 0, atributs: v.atributs, ...v.altre.fitxers }))
  const [mins, grans] = await Promise.all([urls(fotos.map((f) => f.miniatura)), urls(fotos.map((f) => f.ruta))])
  fotos.forEach((f, i) => Object.assign(f, { urlMin: mins[i], url: grans[i] }))

  const on = visibles(sortints).find((v) => v.tipus === 'on') ?? null

  const dits = [
    ...visibles(sortints).filter((v) => !NO_CONNECTATS.includes(v.tipus)).map((v) => ({ ...v, sentit: 'surt' })),
    ...visibles(entrants)
      .filter((v) => v.tipus !== 'mostra' && v.altre.tipus !== 'mitja')
      .map((v) => ({ ...v, sentit: 'entra' })),
  ]
    .map((v) => ({ ...v.altre, tipusElement: v.altre.tipus, vincle: v.id, tipus: v.tipus, sentit: v.sentit }))
  const connectats = (await ambDeduits(node, dits)).sort((a, b) => (a.nom ?? '').localeCompare(b.nom ?? '', 'ca'))

  return { ...node, fotos, on: on && { vincle: on.id, ...on.altre }, connectats }
}

/** Desa nom, atributs (sencers) i, si es dona, el tipus d'un element. */
export async function desaElement(id, { nom, tipus, atributs }) {
  comprova(await supabase.from('nodes').update({ nom, atributs, ...(tipus && { tipus }) }).eq('id', id))
}

/** Puja fotos i les afegeix a l'element, al final. Crida enProgres(fetes, errors) després de cada una. */
export async function afegeixFotos(joId, nodeId, fitxers, ordreInicial, enProgres) {
  let errors = 0
  for (let i = 0; i < fitxers.length; i++) {
    try {
      const foto = await pujaFoto(joId, fitxers[i])
      comprova(
        await supabase
          .from('vincles')
          .insert({ jo: joId, origen: foto, desti: nodeId, tipus: 'mostra', atributs: { ordre: ordreInicial + i } }),
      )
    } catch (err) {
      console.error(err)
      errors++
    }
    enProgres?.(i + 1, errors)
  }
  return errors
}

/** Fa que una foto sigui la principal de l'element: la posa davant de totes. */
export async function fesPrincipal(foto, fotos) {
  const ordre = Math.min(...fotos.map((f) => f.ordre)) - 1
  comprova(await supabase.from('vincles').update({ atributs: { ...foto.atributs, ordre } }).eq('id', foto.vincle))
}

/** Treu fotos d'un element (s'amaga el vincle). Les fotos es queden a "Fotos". */
export async function treuFotos(nodeId, fotoIds) {
  comprova(
    await supabase
      .from('vincles')
      .update({ amagat: true })
      .eq('desti', nodeId)
      .eq('tipus', 'mostra')
      .in('origen', fotoIds),
  )
}

/** Connecta dos elements, sense cap nota. Retorna l'id del vincle. */
export async function connecta(joId, origen, desti, paraula = '') {
  return comprova(
    await supabase
      .from('vincles')
      .insert({ jo: joId, origen, desti, tipus: tipusVincle(paraula) })
      .select('id')
      .single(),
  ).id
}

/** Canvia com es connecten dos elements: el tipus i, entre persones, qui n'és l'origen (relacions.js). */
export async function canviaVincle(vincle, { tipus, origen, desti }) {
  comprova(await supabase.from('vincles').update({ tipus, ...(origen && { origen, desti }) }).eq('id', vincle))
}

/** Desa si d'una persona se'n diu 'ell' o 'ella'. Es rellegeixen els atributs per no trepitjar-ne cap. */
export async function posaGenere(id, genere) {
  const { atributs } = comprova(await supabase.from('nodes').select('atributs').eq('id', id).single())
  comprova(await supabase.from('nodes').update({ atributs: { ...atributs, genere } }).eq('id', id))
}

/** Posa, canvia o treu (null) la posició d'un lloc. Es rellegeixen els atributs, com a posaGenere. */
export async function posaPosicio(id, posicio) {
  if (posicio && !esPosicio(posicio)) throw new Error('Aquesta posició no és vàlida.')
  const { posicio: _, ...atributs } = comprova(await supabase.from('nodes').select('atributs').eq('id', id).single()).atributs
  if (posicio) atributs.posicio = { lat: posicio.lat, lon: posicio.lon }
  comprova(await supabase.from('nodes').update({ atributs }).eq('id', id))
}

/** Treu un vincle entre elements: s'amaga, no s'esborra. */
export async function treuVincle(vincle) {
  comprova(await supabase.from('vincles').update({ amagat: true }).eq('id', vincle))
}

/** Canvia el lloc d'un element (vincle 'on'). L'anterior s'amaga. llocId null = cap lloc. */
export async function posaLloc(joId, nodeId, vincleAnterior, llocId) {
  if (vincleAnterior) comprova(await supabase.from('vincles').update({ amagat: true }).eq('id', vincleAnterior))
  if (llocId)
    comprova(await supabase.from('vincles').insert({ jo: joId, origen: nodeId, desti: llocId, tipus: 'on' }))
}

/** Etapes visibles, per ordre de vida. */
export async function carregaEtapes(joId) {
  const etapes = comprova(
    await supabase.from('nodes').select('id, nom, atributs').eq('jo', joId).eq('tipus', 'etapa').eq('amagat', false),
  )
  return etapes.sort((a, b) => (a.atributs.ordre ?? Infinity) - (b.atributs.ordre ?? Infinity))
}

/** Intercanvia l'ordre de dues etapes. */
export async function intercanviaOrdre(a, b) {
  await Promise.all([
    supabase.from('nodes').update({ atributs: { ...a.atributs, ordre: b.atributs.ordre } }).eq('id', a.id),
    supabase.from('nodes').update({ atributs: { ...b.atributs, ordre: a.atributs.ordre } }).eq('id', b.id),
  ]).then((r) => r.forEach(comprova))
}

// ─── Notes i pendents ──────────────────────────────────────────────────────

/** Notes visibles sobre un element, les més noves primer, amb els altres elements de cada nota. */
export async function carregaNotes(nodeId) {
  const files = comprova(
    await supabase
      .from('notes_sobre')
      .select('nota:notes(id, autor, moment, text, ho_diu_ella, amagat, notes_sobre(node:nodes(id, nom, amagat)))')
      .eq('node', nodeId),
  )
  return files
    .map((f) => f.nota)
    .filter((n) => n && !n.amagat)
    .map(({ notes_sobre, ...n }) => ({
      ...n,
      altres: notes_sobre.map((s) => s.node).filter((d) => d && !d.amagat && d.id !== nodeId),
    }))
    .sort((a, b) => b.moment.localeCompare(a.moment))
}

/**
 * Desa una nota sobre uns elements, els vincles nous i, si n'hi ha, un pendent.
 * ⚖️ Crides seguides, sense transacció: si una falla a mitges, el que ja s'ha desat es queda.
 */
export async function desaNota(joId, { text, hoDiuElla, sobre, vincles = [], pendent = null }) {
  const id = nouId()
  comprova(await supabase.from('notes').insert({ id, jo: joId, text, ho_diu_ella: hoDiuElla }))
  comprova(await supabase.from('notes_sobre').insert(sobre.map((node) => ({ nota: id, node }))))
  if (vincles.length)
    comprova(await supabase.from('vincles').insert(vincles.map((v) => ({ jo: joId, ...v }))))
  if (pendent) comprova(await supabase.from('pendents').insert({ jo: joId, ...pendent }))
}

/** Amaga una nota (no s'esborra). */
export async function amagaNota(id) {
  comprova(await supabase.from('notes').update({ amagat: true }).eq('id', id))
}

/** Pendents oberts d'un element (o de tot el joO si nodeId és null), els més antics primer. */
export async function carregaPendents(joId, nodeId = null) {
  let q = supabase
    .from('pendents')
    .select('id, text, autor, creat, node:nodes(id, nom, tipus)')
    .eq('jo', joId)
    .is('fet', null)
    .eq('amagat', false)
    .order('creat')
  if (nodeId) q = q.eq('node', nodeId)
  return comprova(await q)
}

export async function creaPendent(joId, { node = null, text }) {
  comprova(await supabase.from('pendents').insert({ jo: joId, node, text }))
}

export async function marcaFet(id) {
  comprova(await supabase.from('pendents').update({ fet: new Date().toISOString() }).eq('id', id))
}

// ─── Fotos ─────────────────────────────────────────────────────────────────

/**
 * Totes les fotos del joO, també les amagades (`amagada`), les més noves primer, amb la miniatura,
 * la data i els elements on surten (o on tornaran a sortir, si és amagada). `haSortit`: si ha
 * sortit mai en algun, encara que se n'hagi tret.
 */
export async function carregaFotos(joId) {
  const files = comprova(
    await supabase
      .from('nodes')
      .select(
        'id, amagat, fitxers(ruta, miniatura, data_foto), ' +
          'vincles!vincles_origen_fkey(tipus, amagat, element:nodes!vincles_desti_fkey(id, nom, amagat))',
      )
      .eq('jo', joId)
      .eq('tipus', 'mitja')
      .order('creat', { ascending: false }),
  )
  const fotos = files
    .filter((n) => n.fitxers)
    .map((n) => ({
      id: n.id,
      ...n.fitxers,
      amagada: n.amagat,
      elements: n.vincles
        .filter((v) => v.tipus === 'mostra' && !v.amagat && v.element && !v.element.amagat)
        .map((v) => v.element),
      haSortit: haSortit(n.vincles),
    }))
  const [mins, grans] = await Promise.all([urls(fotos.map((f) => f.miniatura)), urls(fotos.map((f) => f.ruta))])
  return fotos.map((f, i) => ({ ...f, urlMin: mins[i], url: grans[i] }))
}

/** Puja fotos sense element (per dir després de què són). Retorna quantes han fallat. */
export async function pujaFotos(joId, fitxers, enProgres) {
  let errors = 0
  for (let i = 0; i < fitxers.length; i++) {
    try {
      await pujaFoto(joId, fitxers[i])
    } catch (err) {
      console.error(err)
      errors++
    }
    enProgres?.(i + 1, errors)
  }
  return errors
}

/** Afegeix fotos a un element, al final de les seves. Les que ja hi són, no es repeteixen. */
export async function afegeixAElement(joId, fotoIds, nodeId) {
  const actuals = comprova(
    await supabase.from('vincles').select('origen, atributs').eq('desti', nodeId).eq('tipus', 'mostra').eq('amagat', false),
  )
  const ja = new Set(actuals.map((v) => v.origen))
  let ordre = actuals.length ? Math.max(...actuals.map((v) => v.atributs.ordre ?? 0)) + 1 : 0
  const nous = fotoIds
    .filter((f) => !ja.has(f))
    .map((origen) => ({ jo: joId, origen, desti: nodeId, tipus: 'mostra', atributs: { ordre: ordre++ } }))
  if (nous.length) comprova(await supabase.from('vincles').insert(nous))
}

/**
 * Elimina fotos per sempre: les dades i, després, els fitxers. Només funciona amb les amagades i les
 * que no han sortit mai a cap element (ho comprova la base de dades, 0007). Si no ha pogut acabar,
 * dona error; es pot repetir sense por, encara que les dades ja no hi siguin.
 */
export async function eliminaFotos(fotos) {
  comprova(await supabase.rpc('elimina_fotos', { ids: fotos.map((f) => f.id) }))
  const rutes = fotos.flatMap((f) => [f.ruta, f.miniatura]).filter(Boolean)
  const bucket = supabase.storage.from(BUCKET)
  comprova(await bucket.remove(rutes))
  // Storage no sempre dona error quan no esborra: es mira si encara hi són
  const queden = comprova(await bucket.createSignedUrls(rutes, 60)).filter((s) => s.signedUrl)
  if (queden.length) throw new Error('Alguna imatge encara existeix')
}

/** Torna a mostrar fotos amagades. Surten on sortien: amagar-les no en va tocar els vincles. */
export async function mostra(ids) {
  comprova(await supabase.from('nodes').update({ amagat: false }).eq('tipus', 'mitja').in('id', ids))
}

/** Amaga nodes (fotos o elements). Els records no s'esborren. */
export async function amaga(ids) {
  comprova(await supabase.from('nodes').update({ amagat: true }).in('id', [].concat(ids)))
}
