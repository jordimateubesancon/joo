import { useState } from 'react'
import { desaNota } from '../api'
import { VINCLE_SENSE_PARAULA, nomTipus } from '../text'
import TriaElement from './TriaElement'

/**
 * Anotar sobre l'element de la fitxa: el text, si ho ha dit ella, amb què s'enllaça
 * (es crea el vincle i la nota hi va també) i un pendent. Tot opcional menys el text.
 */
export default function Anota({ jo, element, connectats, enDesar, enCancelar }) {
  const [text, setText] = useState('')
  const [hoDiuElla, setHoDiuElla] = useState(false)
  const [enllacos, setEnllacos] = useState([]) // [{ id, nom, tipus, paraula }]
  const [triant, setTriant] = useState(false)
  const [pendent, setPendent] = useState(null) // text o null
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)

  const jaConnectats = new Set(connectats.map((c) => c.id))

  function enllaca(e) {
    setTriant(false)
    if (!enllacos.some((x) => x.id === e.id)) setEnllacos([...enllacos, { ...e, paraula: '' }])
  }

  async function desa(ev) {
    ev.preventDefault()
    if (!text.trim()) return
    setDesant(true)
    try {
      await desaNota(jo.id, {
        text: text.trim(),
        hoDiuElla,
        sobre: [element.id, ...enllacos.map((e) => e.id)],
        // Vincle nou si encara no hi era, o si s'hi ha posat una paraula ("hi era", "la feia a")
        vincles: enllacos
          .filter((e) => e.paraula.trim() || !jaConnectats.has(e.id))
          .map((e) => ({ origen: element.id, desti: e.id, tipus: e.paraula.trim() || VINCLE_SENSE_PARAULA })),
        pendent: pendent?.trim() ? { node: element.id, text: pendent.trim() } : null,
      })
      enDesar()
    } catch (err) {
      setError(err)
      setDesant(false)
    }
  }

  return (
    <form className="anota" onSubmit={desa}>
      <textarea
        autoFocus
        rows={3}
        value={text}
        placeholder="Ens hi va pujar el burro Roseau. Del refugi no se'n recorda; del burro, sí."
        onChange={(e) => setText(e.target.value)}
        aria-label="Nota"
      />

      <div className="botons-fila ho-diu">
        <span>Ho ha dit ella?</span>
        <button type="button" className={hoDiuElla ? 'actiu' : ''} aria-pressed={hoDiuElla} onClick={() => setHoDiuElla(true)}>
          Sí
        </button>
        <button type="button" className={!hoDiuElla ? 'actiu' : ''} aria-pressed={!hoDiuElla} onClick={() => setHoDiuElla(false)}>
          No
        </button>
      </div>

      <div className="enllacos">
        {enllacos.map((e, i) => (
          <div key={e.id} className="enllac">
            <span className="xip estatic">
              {e.nom} <small>· {nomTipus(e.tipus)}</small>
            </span>
            <input
              value={e.paraula}
              placeholder="hi era, la feia a… (opcional)"
              aria-label={`Com s'enllaça amb ${e.nom}`}
              onChange={(ev) => setEnllacos(enllacos.map((x, j) => (j === i ? { ...x, paraula: ev.target.value } : x)))}
            />
            <button type="button" className="discret" aria-label={`Treu ${e.nom}`} onClick={() => setEnllacos(enllacos.filter((_, j) => j !== i))}>
              ×
            </button>
          </div>
        ))}
        {triant ? (
          <TriaElement
            jo={jo}
            excloure={[element.id, ...enllacos.map((e) => e.id)]}
            enTriar={enllaca}
            enCancelar={() => setTriant(false)}
          />
        ) : (
          <button type="button" onClick={() => setTriant(true)}>
            + Enllaça amb…
          </button>
        )}
      </div>

      {pendent === null ? (
        <button type="button" className="discret" onClick={() => setPendent('')}>
          + Pendent
        </button>
      ) : (
        <label>
          Pendent
          <input autoFocus value={pendent} placeholder="buscar més fotos del refugi" onChange={(e) => setPendent(e.target.value)} />
        </label>
      )}

      {error && <p className="error">{error.message}</p>}
      <div className="botons-fila">
        <button type="submit" className="principal" disabled={desant || !text.trim()}>
          Desa
        </button>
        <button type="button" className="discret" onClick={enCancelar}>
          Cancel·la
        </button>
      </div>
    </form>
  )
}
