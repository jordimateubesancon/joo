import { useState } from 'react'
import { connecta, posaParaula, treuVincle } from '../api'
import { VINCLE_SENSE_PARAULA } from '../text'
import TriaElement from './TriaElement'

/** El lloc d'un altre element ('on'): es veu des d'aquí, però la paraula no es pot canviar. */
const esLloc = (c) => c.tipus === 'on'

/** Com es llegeix un vincle des d'aquesta fitxa. */
function paraulaDe(c) {
  if (esLloc(c)) return 'aquí'
  return c.tipus === VINCLE_SENSE_PARAULA ? '' : c.tipus
}

/**
 * Els elements connectats de la fitxa: navegar-hi, connectar-ne de nous sense escriure cap
 * nota, canviar la paraula de cada vincle i treure'n.
 * enCanviar torna a carregar els connectats.
 */
export default function Connectats({ jo, element, connectats, enObrir, enCanviar }) {
  const [mode, setMode] = useState(null) // null | 'tria' | 'edita'
  const [paraules, setParaules] = useState({}) // les canviades: { [vincle]: text }
  const [focus, setFocus] = useState(null) // vincle que s'acaba de triar
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)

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
    setParaules({})
    setFocus(null)
  }

  /** Es connecta de seguida; la paraula, opcional, es pot posar després. Si ja ho estava, s'edita. */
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

  function desa(e) {
    e.preventDefault()
    fes(async () => {
      const canviades = connectats.filter((c) => c.vincle in paraules && paraules[c.vincle].trim() !== paraulaDe(c))
      await Promise.all(canviades.map((c) => posaParaula(c.vincle, paraules[c.vincle])))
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

  return (
    <section>
      <h2>Connectats</h2>
      {error && <p className="error">{error.message}</p>}

      {mode === 'edita' ? (
        <form className="enllacos" onSubmit={desa}>
          {connectats.map((c) => (
            <div key={c.vincle} className="enllac connexio">
              <strong>{c.nom || '(sense nom)'}</strong>
              {esLloc(c) ? (
                <span className="ajuda">aquí (és el seu «On»)</span>
              ) : (
                <input
                  autoFocus={c.vincle === focus}
                  value={paraules[c.vincle] ?? paraulaDe(c)}
                  placeholder="hi va néixer, germana… (opcional)"
                  aria-label={`Com es connecta amb ${c.nom}`}
                  onChange={(e) => setParaules({ ...paraules, [c.vincle]: e.target.value })}
                />
              )}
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
                  {paraulaDe(c) && <small> · {paraulaDe(c)}</small>}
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
