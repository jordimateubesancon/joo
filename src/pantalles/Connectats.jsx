import { useState } from 'react'
import { canviaVincle, connecta, posaGenere, treuVincle } from '../api'
import { MAX_SENSE_GRUPS, esRol, nomGrup, perGrups } from '../graf'
import { ROLS, esPersona, llegeixVincle, paraulaRol, rolDe, vincleDeRol } from '../relacions'
import { VINCLE_SENSE_PARAULA, tipusVincle } from '../text'
import TriaElement from './TriaElement'

/** El lloc d'un altre element ('on'): es veu des d'aquí, però la paraula no es pot canviar. */
const esLloc = (c) => c.tipus === 'on'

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
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)

  const socPersona = esPersona(element.tipus)
  const entrePersones = (c) => socPersona && esPersona(c.tipusElement)
  const llegeix = (c) =>
    llegeixVincle({
      tipus: c.tipus,
      socOrigen: c.sentit === 'surt',
      entrePersones: entrePersones(c),
      genere: c.atributs?.genere,
    })

  /** Com està ara: el rol ('' si cap, 'altra' si és una paraula lliure) i la paraula. */
  function actual(c) {
    const rol = entrePersones(c) && rolDe(c.tipus, c.sentit === 'surt')
    if (rol) return { rol: rol.id, text: '' }
    const text = llegeix(c) ?? ''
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
      let vincle = connectats.find((c) => c.id === altre.id)?.vincle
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
    if (!entrePersones(c)) return { tipus: tipusVincle(text) }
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
      }
      edita(null)
    })
  }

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
        placeholder={entrePersones(c) ? 'la sogra, la veïna…' : 'hi va néixer, la feia a… (opcional)'}
        aria-label={`Com es connecta amb ${c.nom}`}
        onChange={(e) => canvia(c, { text: e.target.value })}
      />
    )
    if (!entrePersones(c)) return paraula
    // Una paraula escrita des de l'altra fitxa: aquí no es llegeix, però s'ha de saber que hi és
    const alAltra = !llegeix(c) && c.tipus !== VINCLE_SENSE_PARAULA && !canvi
    return (
      <>
        <select
          autoFocus
          value={rol}
          aria-label={`Què és ${c.nom}`}
          onChange={(e) => canvia(c, { rol: e.target.value, text: '' })}
        >
          <option value="">Què és?</option>
          {ROLS.map((r) => (
            <option key={r.id} value={r.id}>
              {paraulaRol(r, c.atributs?.genere)}
            </option>
          ))}
          <option value="altra">una altra cosa…</option>
        </select>
        {rol === 'altra' && paraula}
        {alAltra && (
          <span className="ajuda sencer">
            A la fitxa de {c.nom} hi diu «{c.tipus}». Si tries una relació, la substitueix.
          </span>
        )}
      </>
    )
  }

  // Els mateixos grups que al graf. Amb poques connexions, una sola llista sense títols
  const ambGrup = connectats.map((c) => {
    const rol = entrePersones(c) && rolDe(c.tipus, c.sentit === 'surt')
    return { element: c, grup: rol ? rol.id : esPersona(c.tipusElement) ? 'persona' : c.tipusElement }
  })
  const agrupa = connectats.length > MAX_SENSE_GRUPS
  const grups = agrupa ? perGrups(ambGrup) : connectats.length ? [{ grup: null, membres: ambGrup }] : []
  const editant = mode === 'edita'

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
            {c && <div key={c.vincle}>{editor(c)}</div>}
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
