import { useEffect, useMemo, useState } from 'react'
import { carregaElements, creaElement } from '../api'
import { nomTipus, normalitza } from '../text'

const compacte = (t) => normalitza(t).replace(/ /g, '')

/**
 * Buscar un element o crear-lo al moment. Es reaprofita per a "On", "Connecta" i "Enllaça amb…".
 * tipus: limita la cerca (i el tipus del nou) a un tipus; si no, el nou es crea com a tipusNou.
 */
export default function TriaElement({ jo, tipus, tipusNou = 'persona', excloure = [], enTriar, enCancelar }) {
  const [elements, setElements] = useState(null)
  const [text, setText] = useState('')
  const [nouTipus, setNouTipus] = useState(tipus ?? tipusNou)
  const [error, setError] = useState(null)

  useEffect(() => {
    carregaElements(jo.id).then(setElements).catch(setError)
  }, [jo.id])

  const trobats = useMemo(() => {
    const q = compacte(text)
    if (!elements || !q) return []
    return elements
      .filter((e) => !excloure.includes(e.id))
      .filter((e) => !tipus || e.tipus === tipus)
      .filter((e) => compacte(e.nom).includes(q) || compacte(e.atributs.com_lanomena).includes(q))
      .sort((a, b) => (a.nom ?? '').localeCompare(b.nom ?? '', 'ca'))
      .slice(0, 8)
  }, [elements, text, tipus, excloure])

  async function crea() {
    try {
      const nom = text.trim()
      const id = await creaElement(jo.id, { nom, tipus: nouTipus })
      enTriar({ id, nom, tipus: nouTipus })
    } catch (err) {
      setError(err)
    }
  }

  // Es mira a tots, també als exclosos, per no crear-ne un de repetit
  const exacte = !elements || elements.some((e) => (!tipus || e.tipus === tipus) && compacte(e.nom) === compacte(text))

  return (
    <div className="tria">
      <input
        autoFocus
        type="search"
        placeholder={tipus === 'lloc' ? 'Busca un lloc…' : 'Busca…'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
      {error && <p className="error">{error.message}</p>}
      <ul className="opcions">
        {trobats.map((e) => (
          <li key={e.id}>
            <button type="button" onClick={() => enTriar(e)}>
              {e.nom} <span className="ajuda">· {nomTipus(e.tipus)}</span>
            </button>
          </li>
        ))}
        {text.trim() && !exacte && (
          <li className="crea">
            <button type="button" onClick={crea}>
              + Crea «{text.trim()}»{tipus && <span className="ajuda"> · {nomTipus(tipus)}</span>}
            </button>
            {!tipus && (
              <select value={nouTipus} onChange={(e) => setNouTipus(e.target.value)} aria-label="Tipus del nou">
                {['persona', 'animal', 'lloc', 'fet', 'saber', 'etapa'].map((t) => (
                  <option key={t} value={t}>
                    {nomTipus(t)}
                  </option>
                ))}
              </select>
            )}
          </li>
        )}
      </ul>
      <button type="button" className="discret" onClick={enCancelar}>
        Cancel·la
      </button>
    </div>
  )
}
