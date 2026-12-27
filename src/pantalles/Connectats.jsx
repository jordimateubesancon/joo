import { useState } from 'react'
import { canviaVincle, connecta, posaGenere, treuVincle } from '../api'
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
 * enCanviar torna a carregar els connectats; enGenere avisa que ja se sap el d'aquesta fitxa.
 */
export default function Connectats({ jo, element, connectats, enObrir, enCanviar, enGenere }) {
  const [mode, setMode] = useState(null) // null | 'tria' | 'edita'
  const [canvis, setCanvis] = useState({}) // { [vincle]: { rol, text } }
  const [focus, setFocus] = useState(null) // vincle que s'acaba de triar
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
  const valor = (c) => canvis[c.vincle] ?? actual(c)
  const canvia = (c, canvi) => setCanvis({ ...canvis, [c.vincle]: { ...valor(c), ...canvi } })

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

  function tanca() {
    setMode(null)
    setCanvis({})
    setFocus(null)
  }

  /** Es connecta de seguida; com, opcional, es pot dir després. Si ja ho estava, s'edita. */
  const tria = (altre) =>
    fes(async () => {
      let vincle = connectats.find((c) => c.id === altre.id)?.vincle
      if (!vincle) {
        vincle = await connecta(jo.id, element.id, altre.id)
        await enCanviar()
      }
      setFocus(vincle)
      setMode('edita')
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

  function desa(e) {
    e.preventDefault()
    fes(async () => {
      const canviades = connectats.filter((c) => {
        const [a, b] = [actual(c), valor(c)]
        return a.rol !== b.rol || a.text !== b.text.trim()
      })
      await Promise.all(canviades.map((c) => canviaVincle(c.vincle, nou(c))))
      if (canviades.length) await enCanviar()
      tanca()
    })
  }

  function treu(c) {
    if (!confirm(`Vols treure la connexió amb ${c.nom || '(sense nom)'}? L'element i les notes es queden.`)) return
    fes(async () => {
      await treuVincle(c.vincle)
      await enCanviar()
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
        autoFocus={c.vincle === focus}
        value={text}
        placeholder={entrePersones(c) ? 'la sogra, la veïna…' : 'hi va néixer, la feia a… (opcional)'}
        aria-label={`Com es connecta amb ${c.nom}`}
        onChange={(e) => canvia(c, { text: e.target.value })}
      />
    )
    if (!entrePersones(c)) return paraula
    // Una paraula escrita des de l'altra fitxa: aquí no es llegeix, però s'ha de saber que hi és
    const alAltra = !llegeix(c) && c.tipus !== VINCLE_SENSE_PARAULA && !canvis[c.vincle]
    return (
      <>
        <select
          autoFocus={c.vincle === focus}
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

  return (
    <section>
      <h2>Connectats</h2>
      {error && <p className="error">{error.message}</p>}

      {mode === 'edita' ? (
        <form className="enllacos" onSubmit={desa}>
          {!element.atributs.genere && connectats.some(entrePersones) && (
            <Genere nom={element.nom} desant={desant} enTriar={(g) => genereDe(element.id, g)} />
          )}
          {connectats.map((c) => (
            <div key={c.vincle} className="enllac connexio">
              <strong>{c.nom || '(sense nom)'}</strong>
              {entrePersones(c) && !c.atributs?.genere && (
                <Genere nom={c.nom} desant={desant} enTriar={(g) => genereDe(c.id, g)} />
              )}
              {camp(c)}
              <button type="button" className="discret" onClick={() => treu(c)} disabled={desant}>
                Treu
              </button>
            </div>
          ))}
          <div className="botons-fila">
            <button type="submit" className="principal" disabled={desant}>
              Desa
            </button>
            <button type="button" className="discret" onClick={tanca}>
              Cancel·la
            </button>
          </div>
        </form>
      ) : (
        <>
          {connectats.length === 0 ? (
            <p className="ajuda">Encara cap.</p>
          ) : (
            <div className="xips">
              {connectats.map((c) => (
                <button key={c.vincle} className="xip" onClick={() => enObrir(c.id)}>
                  {c.nom || '(sense nom)'}
                  {llegeix(c) && <small> · {llegeix(c)}</small>}
                </button>
              ))}
            </div>
          )}
          <div className="connexions-accions">
            {mode === 'tria' ? (
              <TriaElement jo={jo} excloure={[element.id]} enTriar={tria} enCancelar={tanca} />
            ) : (
              <div className="botons-fila">
                <button onClick={() => setMode('tria')}>+ Connecta</button>
                {connectats.length > 0 && (
                  <button className="discret" onClick={() => setMode('edita')}>
                    Edita
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
