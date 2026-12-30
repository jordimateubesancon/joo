import { createClient } from '@supabase/supabase-js'
import { supabase } from '../../src/supabase'
import { exigeixLocal } from './local'

// El client de l'app (src/supabase.js) també ha d'anar contra la base local
const url = exigeixLocal(import.meta.env.VITE_SUPABASE_URL)
exigeixLocal(supabase.supabaseUrl)

/** Client amb tots els permisos: per preparar dades i mirar què hi ha de debò a la base. */
export const admin = createClient(url, process.env.SECRETA_LOCAL, { auth: { persistSession: false } })

export function be({ data, error }) {
  if (error) throw error
  return data
}

/** Crea un joO inventat amb un membre. Retorna { jo, correu }. */
export async function creaJo() {
  const correu = `${crypto.randomUUID()}@exemple.test`
  const { user } = be(await admin.auth.admin.createUser({ email: correu, password: 'contrasenya', email_confirm: true }))
  const { id: jo } = be(await admin.from('jo').insert({ nom: 'Prova' }).select('id').single())
  be(await admin.from('membres').insert({ jo, usuari: user.id, rols: ['acompanyant'] }))
  return { jo, correu }
}

/** Entra a l'app com a aquest membre. */
export async function entra({ correu }) {
  be(await supabase.auth.signInWithPassword({ email: correu, password: 'contrasenya' }))
}

export async function creaElement(jo, nom = 'Element') {
  return be(await admin.from('nodes').insert({ jo, tipus: 'fet', nom }).select('id').single()).id
}

/** Una foto com les que puja l'app: dos fitxers al bucket, la fila i el node. Retorna { id, ruta, miniatura }. */
export async function creaFoto(jo) {
  const id = crypto.randomUUID()
  const [ruta, miniatura] = [`${jo}/${id}.jpg`, `${jo}/${id}_min.jpg`]
  for (const r of [ruta, miniatura]) {
    be(await admin.storage.from('mitjans').upload(r, new Blob(['prova']), { contentType: 'image/jpeg' }))
  }
  be(await admin.from('fitxers').insert({ id, jo, ruta, miniatura }))
  const node = be(await admin.from('nodes').insert({ jo, tipus: 'mitja', fitxer: id }).select('id').single())
  return { id: node.id, ruta, miniatura }
}

export async function posaA(jo, foto, element, ordre = 0) {
  be(await admin.from('vincles').insert({ jo, origen: foto.id, desti: element, tipus: 'mostra', atributs: { ordre } }))
}

/** Els vincles d'una foto, també els amagats. */
export async function vinclesDe(foto) {
  return be(await admin.from('vincles').select('desti, amagat').eq('origen', foto.id))
}

/** La foto, sencera: node, fila i els dos fitxers. */
export async function queEnQueda({ id, ruta, miniatura }) {
  const nodes = be(await admin.from('nodes').select('id').eq('id', id))
  const files = be(await admin.from('fitxers').select('id').eq('ruta', ruta))
  const hiEs = async (r) => !(await admin.storage.from('mitjans').download(r)).error
  return { node: nodes.length === 1, fila: files.length === 1, gran: await hiEs(ruta), petita: await hiEs(miniatura) }
}

export const SENCERA = { node: true, fila: true, gran: true, petita: true }
export const RES = { node: false, fila: false, gran: false, petita: false }
