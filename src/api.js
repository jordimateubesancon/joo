// Totes les lectures i escriptures a Supabase, en un sol lloc.
import exifr from 'exifr/dist/lite.esm.mjs'
import { supabase } from './supabase'

const BUCKET = 'mitjans'
export const TIPUS_PORTA = ['persona', 'lloc', 'fet', 'etapa']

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
 * seva primera foto. ⚖️ Es carreguen tots i el cercador filtra al navegador.
 */
export async function carregaElements(joId) {
  const files = comprova(
    await supabase
      .from('nodes')
      .select(
        'id, nom, tipus, atributs, ' +
          'vincles!vincles_desti_fkey(tipus, atributs, amagat, foto:nodes!vincles_origen_fkey(amagat, fitxers(miniatura)))',
      )
      .eq('jo', joId)
      .neq('tipus', 'mitja')
      .eq('amagat', false),
  )
  const elements = files.map(({ vincles, ...e }) => {
    const fotos = vincles
      .filter((v) => v.tipus === 'mostra' && !v.amagat && v.foto && !v.foto.amagat && v.foto.fitxers)
      .sort((a, b) => (a.atributs.ordre ?? 0) - (b.atributs.ordre ?? 0))
    return { ...e, nFotos: fotos.length, miniatura: fotos[0]?.foto.fitxers.miniatura ?? null }
  })
  const mins = await urls(elements.map((e) => e.miniatura))
  return elements.map((e, i) => ({ ...e, urlMin: mins[i] ?? null }))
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
      .select('id, tipus, atributs, altre:nodes!vincles_origen_fkey(id, nom, tipus, amagat, fitxers(ruta, miniatura, data_foto))')
      .eq('desti', id)
      .eq('amagat', false),
    supabase
      .from('vincles')
      .select('id, tipus, atributs, altre:nodes!vincles_desti_fkey(id, nom, tipus, amagat)')
      .eq('origen', id)
      .eq('amagat', false),
  ]).then((r) => r.map(comprova))

  const visibles = (vs) => vs.filter((v) => v.altre && !v.altre.amagat)

  const fotos = visibles(entrants)
    .filter((v) => v.tipus === 'mostra' && v.altre.fitxers)
    .sort((a, b) => (a.atributs.ordre ?? 0) - (b.atributs.ordre ?? 0))
    .map((v) => ({ vincle: v.id, id: v.altre.id, ordre: v.atributs.ordre ?? 0, ...v.altre.fitxers }))
  const [mins, grans] = await Promise.all([urls(fotos.map((f) => f.miniatura)), urls(fotos.map((f) => f.ruta))])
  fotos.forEach((f, i) => Object.assign(f, { urlMin: mins[i], url: grans[i] }))

  const on = visibles(sortints).find((v) => v.tipus === 'on') ?? null

  const connectats = [
    ...visibles(sortints).filter((v) => !NO_CONNECTATS.includes(v.tipus)).map((v) => ({ ...v, sentit: 'surt' })),
    ...visibles(entrants)
      .filter((v) => v.tipus !== 'mostra' && v.altre.tipus !== 'mitja')
      .map((v) => ({ ...v, sentit: 'entra' })),
  ]
    .map((v) => ({ vincle: v.id, tipus: v.tipus, sentit: v.sentit, ...v.altre }))
    .sort((a, b) => (a.nom ?? '').localeCompare(b.nom ?? '', 'ca'))

  return { ...node, fotos, on: on && { vincle: on.id, ...on.altre }, connectats }
}

/** Desa nom i atributs (sencers) d'un element. */
export async function desaElement(id, { nom, atributs }) {
  comprova(await supabase.from('nodes').update({ nom, atributs }).eq('id', id))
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

// ─── Fotos i portes ────────────────────────────────────────────────────────

/** Fotos visibles del "jo", les més noves primer, amb la URL de la miniatura. */
export async function carregaFotos(joId) {
  const files = comprova(
    await supabase
      .from('nodes')
      .select('id, fitxers(ruta, miniatura)')
      .eq('jo', joId)
      .eq('tipus', 'mitja')
      .eq('amagat', false)
      .order('creat', { ascending: false }),
  )
  const fotos = files.map((n) => ({ id: n.id, ruta: n.fitxers.ruta, miniatura: n.fitxers.miniatura }))
  const mins = await urls(fotos.map((f) => f.miniatura))
  return fotos.map((f, i) => ({ ...f, urlMin: mins[i] }))
}

/** Portes visibles, cadascuna amb els ids de les seves fotos en ordre. */
export async function carregaPortes(joId) {
  const portes = comprova(
    await supabase
      .from('nodes')
      .select('id, nom, tipus, atributs, vincles!vincles_desti_fkey(origen, tipus, atributs, amagat)')
      .eq('jo', joId)
      .in('tipus', TIPUS_PORTA)
      .eq('amagat', false)
      .order('nom'),
  )
  return portes.map(({ vincles, ...p }) => ({
    ...p,
    fotoIds: vincles
      .filter((v) => v.tipus === 'mostra' && !v.amagat)
      .sort((a, b) => (a.atributs.ordre ?? 0) - (b.atributs.ordre ?? 0))
      .map((v) => v.origen),
  }))
}

/** Crea o actualitza una porta i les seves fotos (en ordre). No esborra: amaga. */
export async function desaPorta(joId, { id, nom, tipus, nota, atributs = {} }, fotoIds) {
  const camps = { nom, tipus, atributs: { ...atributs, nota: nota || undefined } }
  if (id) {
    comprova(await supabase.from('nodes').update(camps).eq('id', id))
  } else {
    id = comprova(
      await supabase.from('nodes').insert({ jo: joId, ...camps }).select('id').single(),
    ).id
  }

  const actuals = comprova(
    await supabase.from('vincles').select('id, origen, atributs').eq('desti', id).eq('tipus', 'mostra'),
  )
  for (const v of actuals) {
    const ordre = fotoIds.indexOf(v.origen)
    const canvis = ordre < 0 ? { amagat: true } : { amagat: false, atributs: { ...v.atributs, ordre } }
    comprova(await supabase.from('vincles').update(canvis).eq('id', v.id))
  }
  const noves = fotoIds
    .map((origen, ordre) => ({ jo: joId, origen, desti: id, tipus: 'mostra', atributs: { ordre } }))
    .filter((v) => !actuals.some((a) => a.origen === v.origen))
  if (noves.length) comprova(await supabase.from('vincles').insert(noves))
}

/**
 * Elimina fotos pujades per error. Només funciona amb fotos que no són en cap porta
 * (ho comprova la base de dades). Primer les files, després els fitxers del bucket.
 */
export async function eliminaFotos(ids) {
  const rutes = comprova(await supabase.rpc('elimina_fotos', { ids }))
  if (rutes?.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(rutes)
    if (error) console.error('Les fotos s\'han eliminat, però no tots els fitxers', error)
  }
}

/** Amaga un node (porta o foto). Els records no s'esborren. */
export async function amaga(nodeId) {
  comprova(await supabase.from('nodes').update({ amagat: true }).eq('id', nodeId))
}

// ─── Converses ─────────────────────────────────────────────────────────────

export async function conversesPendents(joId) {
  return comprova(
    await supabase
      .from('converses')
      .select('id, inici, presents')
      .eq('jo', joId)
      .eq('estat', 'pendent')
      .order('inici', { ascending: false }),
  )
}

export async function iniciaConversa(joId, presents) {
  return comprova(
    await supabase.from('converses').insert({ jo: joId, presents }).select('id').single(),
  ).id
}

// Els esdeveniments s'envien un darrere l'altre (en cua) perquè arribin en l'ordre en què passen.
let cuaAnotacions = Promise.resolve()

/** Registre automàtic. No bloqueja la pantalla: si falla, només ho diu a la consola. */
export function anota(conversa, tipus, objecte = null, dades = {}) {
  cuaAnotacions = cuaAnotacions.then(async () => {
    const { error } = await supabase.from('esdeveniments').insert({ conversa, tipus, objecte, dades })
    if (error) console.error('No s\'ha pogut anotar', tipus, error)
  })
  return cuaAnotacions
}

export async function tancaConversa(id) {
  comprova(await supabase.from('converses').update({ fi: new Date().toISOString() }).eq('id', id))
}

export async function desaComHaAnat(id, text) {
  comprova(
    await supabase.from('converses').update({ com_ha_anat: text, estat: 'tancada' }).eq('id', id),
  )
}
