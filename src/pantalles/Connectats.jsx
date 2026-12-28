import { useState } from 'react'
import { canviaVincle, connecta, posaGenere, posaPare, preguntesFamilia, treuVincle } from '../api'
import { deNom, llista, nomDePila, paraulaFills } from '../familia'
import { MAX_SENSE_GRUPS, esRol, nomGrup, perGrups } from '../graf'
import { ROLS, esPersona, esViu, llegeixVincle, paraulaRol, rolDe, vincleDeRol } from '../relacions'
import { VINCLE_SENSE_PARAULA, tipusVincle } from '../text'
import TriaElement from './TriaElement'

/** El lloc d'un altre element ('on'): es veu des d'aquí, però la paraula no es pot canviar. */
const esLloc = (c) => c.tipus === 'on'

/** "La Mariona i la Rut també són filles de la Teresa?" */
function textPregunta({ pare, fills }) {
  const noms = llista(fills.map((f) => f.nom))
  return `${noms} també ${fills.length > 1 ? 'són' : 'és'} ${paraulaFills(fills)} ${deNom(nomDePila(pare.nom, fills), pare.atributs.genere)}?`
}

/** Ell o ella: només es pregunta si encara no se sap. Fa falta per dir "fill" o "filla". */
function Genere({ nom, enTriar, desant }) {
  return (
    <span className="genere">
      <span className="ajuda">{nom} és…</span>
      {['ell', 'ella'].map((g) => (
        <button type="button" key={g} className="petit" onClick={() => enTriar(g)} disabled={desant}>
          {g}
        </button>
      ))}
    </span>
  )
}

/**
 * Els elements connectats de la fitxa: navegar-hi, connectar-ne de nous sense escriure cap
 * nota, dir com es connecten i treure'n. Entre persones es tria la relació d'una llista.
 * Si n'hi ha moltes, van per grups, com al graf. S'editen d'una en una, al seu lloc.
 * enCanviar torna a carregar els connectats; enGenere avisa que ja se sap el d'aquesta fitxa.
 */
export default function Connectats({ jo, element, connectats, enObrir, enCanviar, enGenere }) {
  const [mode, setMode] = useState(null) // null | 'tria' | 'edita'
  const [obert, setObert] = useState(null) // vincle que s'està editant
  const [canvi, setCanvi] = useState(null) // el que s'hi ha posat: { rol, text }
  const [preguntes, setPreguntes] = useState([]) // [{ pare, fills }]: "També és filla de la Teresa?"
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)

  const socPersona = esPersona(element.tipus)
  const entrePersones = (c) => socPersona && esPersona(c.tipusElement)
  const entreVius = (c) => esViu(element.tipus) && esViu(c.tipusElement)
  const deduit = (c) => ROLS.find((r) => r.id === c.rolDeduit)
  /** Com es llegeix el que s'ha dit a mà, sense el que es dedueix. */
  const llegeixDit = (c) =>
    llegeixVincle({
      tipus: c.tipus,
      socOrigen: c.sentit === 'surt',
      entreVius: entreVius(c),
      genere: c.atributs?.genere,
    })
  const llegeix = (c) => llegeixDit(c) ?? (deduit(c) ? paraulaRol(deduit(c), c.atributs?.genere) : null)

  /** Com està ara: el rol ('' si cap, 'altra' si és una paraula lliure) i la paraula. */
  function actual(c) {
    const rol = entrePersones(c) && rolDe(c.tipus, c.sentit === 'surt')
    if (rol) return { rol: rol.id, text: '' }
    const text = llegeixDit(c) ?? ''
    return { rol: text ? 'altra' : '', text }
  }
  const valor = (c) => canvi ?? actual(c)
  const canvia = (c, nou) => setCanvi({ ...valor(c), ...nou })

  async function fes(accio) {
    setDesant(true)
    setError(null)
    try {
      await accio()
    } catch (err) {
      setError(err)
    }
    setDesant(false)
  }

  /** Obre una connexió per editar-la, o tanca la que hi hagi (null). */
  function edita(vincle) {
    setObert(vincle)
    setCanvi(null)
  }

  /** Es connecta de seguida; com, opcional, es pot dir després. Si ja ho estava, s'edita. */
  const tria = (altre) =>
    fes(async () => {
      let vincle = connectats.find((c) => c.id === altre.id && !c.deduit)?.vincle
      if (!vincle) {
        vincle = await connecta(jo.id, element.id, altre.id)
        await enCanviar()
      }
      setMode(null)
      edita(vincle)
    })

  /** El que s'ha de desar d'una connexió, segons el que s'hi ha posat. */
  function nou(c) {
    const { rol, text } = valor(c)
    if (!entreVius(c)) return { tipus: tipusVincle(text) }
    if (!entrePersones(c)) return { origen: element.id, desti: c.id, tipus: tipusVincle(text) }
    const triat = ROLS.find((r) => r.id === rol)
    if (triat) return vincleDeRol(triat, element.id, c.id)
    // La paraula lliure es llegeix des d'aquí: l'origen ha de ser aquesta fitxa
    return { origen: element.id, desti: c.id, tipus: rol === 'altra' ? tipusVincle(text) : VINCLE_SENSE_PARAULA }
  }

  function desa(e, c) {
    e.preventDefault()
    fes(async () => {
      const [a, b] = [actual(c), valor(c)]
      if (a.rol !== b.rol || a.text !== b.text.trim()) {
        await canviaVincle(c.vincle, nou(c))
        await enCanviar()
        if (['pare', 'fill', 'parella'].includes(b.rol)) setPreguntes(await preguntesFamilia(jo.id, element.id, c.id))
      }
      edita(null)
    })
  }

  /** Resposta a la primera pregunta. Si és que no, no es torna a fer fins que es canviï la relació. */
  const respon = (si) =>
    fes(async () => {
      const [{ pare, fills }, ...resta] = preguntes
      if (si) {
        for (const f of fills) await posaPare(jo.id, pare.id, f.id)
        await enCanviar()
      }
      setPreguntes(resta)
    })

  function treu(c) {
    if (!confirm(`Vols treure la connexió amb ${c.nom || '(sense nom)'}? L'element i les notes es queden.`)) return
    fes(async () => {
      await treuVincle(c.vincle)
      await enCanviar()
      edita(null)
    })
  }

  const genereDe = (id, genere) =>
    fes(async () => {
      await posaGenere(id, genere)
      if (id === element.id) enGenere(genere)
      else await enCanviar()
    })

  function camp(c) {
    if (esLloc(c)) return <span className="ajuda">aquí (és el seu «On»)</span>
    const { rol, text } = valor(c)
    const paraula = (
      <input
        autoFocus
        value={text}
        placeholder={entrePersones(c) ? 'la sogra, la veïna…' : entreVius(c) ? 'la seva gossa… (opcional)' : 'hi va néixer, la feia a… (opcional)'}
        aria-label={`Com es connecta amb ${c.nom}`}
        onChange={(e) => canvia(c, { text: e.target.value })}
      />
    )
    // Una paraula escrita des de l'altra fitxa: aquí no es llegeix, però s'ha de saber que hi és
    const alAltra = !llegeixDit(c) && c.tipus !== VINCLE_SENSE_PARAULA && !canvi
    const avis = alAltra && (
      <span className="ajuda sencer">
        A la fitxa de {c.nom} hi diu «{c.tipus}». Si hi poses una altra cosa, la substitueix.
      </span>
    )
    if (!entrePersones(c))
      return (
        <>
          {paraula}
          {entreVius(c) && avis}
        </>
      )
    return (
      <>
        <select
          autoFocus
          value={rol}
          aria-label={`Què és ${c.nom}`}
          onChange={(e) => canvia(c, { rol: e.target.value, text: '' })}
        >
          <option value="">{deduit(c) ? `${paraulaRol(deduit(c), c.atributs?.genere)} (ho dedueix joO)` : 'Què és?'}</option>
          {ROLS.map((r) => (
            <option key={r.id} value={r.id}>
              {paraulaRol(r, c.atributs?.genere)}
            </option>
          ))}
          <option value="altra">una altra cosa…</option>
        </select>
        {rol === 'altra' && paraula}
        {avis}
      </>
    )
  }

  // Els mateixos grups que al graf. Amb poques connexions, una sola llista sense títols
  const ambGrup = connectats.map((c) => {
    const rol = entrePersones(c) && rolDe(c.tipus, c.sentit === 'surt')
    return { element: c, grup: rol ? rol.id : c.rolDeduit ? c.rolDeduit : esPersona(c.tipusElement) ? 'persona' : c.tipusElement }
  })
  const agrupa = connectats.length > MAX_SENSE_GRUPS
  const grups = agrupa ? perGrups(ambGrup) : connectats.length ? [{ grup: null, membres: ambGrup }] : []
  const editant = mode === 'edita'

  /** El que es dedueix no s'edita: es canvia posant bé els pares. */
  const perQue = (c) => (
    <div className="enllac connexio">
      <strong>{c.nom || '(sense nom)'}</strong>
      <p className="ajuda">
        {llegeix(c)}: ho dedueix joO, perquè{' '}
        {c.tipus === 'rel:germans' ? 'tenen el mateix pare o la mateixa mare' : 'sap qui són els pares'}. Si no és així, canvia els
        pares.
      </p>
      <button type="button" className="discret" onClick={() => enObrir(c.id)}>
        Obre la seva fitxa
      </button>
    </div>
  )

  const editor = (c) => (
    <form className="enllac connexio" onSubmit={(e) => desa(e, c)}>
      <strong>{c.nom || '(sense nom)'}</strong>
      {entrePersones(c) && !element.atributs.genere && (
        <Genere nom={element.nom} desant={desant} enTriar={(g) => genereDe(element.id, g)} />
      )}
      {entrePersones(c) && !c.atributs?.genere && (
        <Genere nom={c.nom} desant={desant} enTriar={(g) => genereDe(c.id, g)} />
      )}
      {camp(c)}
      <div className="botons-fila sencer">
        {!esLloc(c) && (
          <button type="submit" className="principal" disabled={desant}>
            Desa
          </button>
        )}
        <button type="button" className="discret" onClick={() => edita(null)}>
          Cancel·la
        </button>
        <button type="button" className="discret treu" onClick={() => treu(c)} disabled={desant}>
          Treu la connexió
        </button>
      </div>
    </form>
  )

  return (
    <section>
      <h2>Connectats{agrupa && ` (${connectats.length})`}</h2>
      {error && <p className="error">{error.message}</p>}
      {preguntes.length > 0 && (
        <div className="avis" role="status">
          <p>{textPregunta(preguntes[0])}</p>
          <div className="botons-fila">
            <button className="principal" onClick={() => respon(true)} disabled={desant}>
              Sí
            </button>
            <button onClick={() => respon(false)} disabled={desant}>
              No
            </button>
          </div>
        </div>
      )}
      {!connectats.length && <p className="ajuda">Encara cap.</p>}
      {editant && <p className="ajuda">Toca la connexió que vulguis canviar o treure.</p>}

      {grups.map(({ grup, membres }) => {
        const c = membres.find((m) => m.element.vincle === obert)?.element
        return (
          <div key={grup ?? 'tots'} className="grup">
            {grup && <h3>{nomGrup(grup, ambGrup)}</h3>}
            <div className="xips">
              {membres.map(({ element: m }) => {
                // El títol del grup ja diu la relació ("Fills"): no es repeteix a cadascú
                const paraula = !(grup && esRol(grup)) && llegeix(m)
                return (
                  <button
                    key={m.vincle}
                    className={`xip${editant ? ' editable' : ''}${m.vincle === obert ? ' obert' : ''}`}
                    aria-expanded={editant ? m.vincle === obert : undefined}
                    onClick={() => (editant ? edita(m.vincle === obert ? null : m.vincle) : enObrir(m.id))}
                  >
                    {m.nom || '(sense nom)'}
                    {paraula && <small> · {paraula}</small>}
                  </button>
                )
              })}
            </div>
            {c && <div key={c.vincle}>{c.deduit ? perQue(c) : editor(c)}</div>}
          </div>
        )
      })}

      <div className="connexions-accions">
        {mode === 'tria' ? (
          <TriaElement jo={jo} excloure={[element.id]} enTriar={tria} enCancelar={() => setMode(null)} />
        ) : editant ? (
          <button
            onClick={() => {
              setMode(null)
              edita(null)
            }}
          >
            Fet
          </button>
        ) : (
          <div className="botons-fila">
            <button
              onClick={() => {
                setMode('tria')
                edita(null)
              }}
            >
              + Connecta
            </button>
            {connectats.length > 0 && (
              <button className="discret" onClick={() => setMode('edita')}>
                Edita
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
