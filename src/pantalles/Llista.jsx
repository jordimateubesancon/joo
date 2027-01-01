import { useEffect, useMemo, useState } from 'react'
import { carregaElements, creaElement } from '../api'
import { TIPUS, nFotos, nomTipus, normalitza, ordena } from '../text'

// Compara sense espais: "cal arnau" troba "Ca l'Arnau".
const compacte = (t) => normalitza(t).replace(/ /g, '')

/** Filtre "Persones" inclou la protagonista. */
function delFiltre(e, filtre) {
  if (filtre === 'tot') return true
  if (filtre === 'persona') return e.tipus === 'persona' || e.tipus === 'protagonista'
  return e.tipus === filtre
}

/**
 * Llista: cercador, filtres i tots els elements. S'hi arriba pel cercador de l'Inici.
 * La cerca i el filtre viuen a App perquè es conservin en tornar d'una fitxa.
 */
export default function Llista({ jo, cerca, setCerca, escriu, comencaNou, enObrir, enCrear }) {
  const [elements, setElements] = useState(null)
  const [error, setError] = useState(null)
  const { text, filtre } = cerca
  // Proposa el nom que s'està buscant i el tipus del filtre
  const proposta = () => ({ nom: text.trim(), tipus: filtre === 'tot' ? 'persona' : filtre })
  const [nou, setNou] = useState(comencaNou ? proposta : null) // { nom, tipus }

  useEffect(() => {
    carregaElements(jo.id).then(setElements).catch(setError)
  }, [jo.id])

  const visibles = useMemo(() => {
    if (!elements) return []
    const q = compacte(text)
    return elements
      .filter((e) => delFiltre(e, filtre))
      .filter((e) => !q || compacte(e.nom).includes(q) || compacte(e.atributs.com_lanomena).includes(q))
      .sort(ordena)
  }, [elements, text, filtre])

  function obreNou() {
    setNou(proposta())
  }

  async function desaNou(e) {
    e.preventDefault()
    const nom = nou.nom.trim()
    if (!nom) return
    try {
      const atributs = {}
      if (nou.tipus === 'etapa') {
        // Nova etapa: al final de la vida, fins que es reordeni a la fitxa
        const ordres = elements.filter((x) => x.tipus === 'etapa').map((x) => x.atributs.ordre ?? 0)
        atributs.ordre = ordres.length ? Math.max(...ordres) + 1 : 0
      }
      const id = await creaElement(jo.id, { nom, tipus: nou.tipus, atributs })
      setNou(null)
      enCrear(id)
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="llista">
      <div className="cercador">
        <input
          type="search"
          autoFocus={escriu}
          placeholder="Busca…"
          aria-label="Busca"
          value={text}
          onChange={(e) => setCerca({ ...cerca, text: e.target.value })}
          autoComplete="off"
        />
        <div className="filtres" role="group" aria-label="Filtres">
          {[{ id: 'tot', pl: 'Tot' }, ...TIPUS].map((t) => (
            <button
              key={t.id}
              className={filtre === t.id ? 'actiu' : ''}
              aria-pressed={filtre === t.id}
              onClick={() => setCerca({ ...cerca, filtre: t.id })}
            >
              {t.pl}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error">{error.message}</p>}

      {nou ? (
        <form className="nou" onSubmit={desaNou}>
          <label>
            Nom
            <input autoFocus value={nou.nom} onChange={(e) => setNou({ ...nou, nom: e.target.value })} />
          </label>
          <div className="filtres" role="group" aria-label="Tipus">
            {TIPUS.map((t) => (
              <button
                type="button"
                key={t.id}
                className={nou.tipus === t.id ? 'actiu' : ''}
                aria-pressed={nou.tipus === t.id}
                onClick={() => setNou({ ...nou, tipus: t.id })}
              >
                {t.u}
              </button>
            ))}
          </div>
          <div className="botons-fila">
            <button type="submit" className="principal" disabled={!nou.nom.trim()}>
              Crea
            </button>
            <button type="button" className="discret" onClick={() => setNou(null)}>
              Cancel·la
            </button>
          </div>
        </form>
      ) : (
        <div className="botons-fila">
          <button onClick={obreNou}>+ Nou</button>
        </div>
      )}

      {elements === null ? (
        <p className="ajuda">…</p>
      ) : visibles.length === 0 ? (
        <p className="ajuda">
          {text ? `No hi ha res amb "${text}".` : 'Encara no hi ha res.'}{' '}
          {!nou && (
            <button className="discret" onClick={obreNou}>
              Crea'l
            </button>
          )}
        </p>
      ) : (
        <ul className="elements">
          {visibles.map((e) => (
            <li key={e.id}>
              <button className="element" onClick={() => enObrir(e.id)}>
                {e.urlMin ? <img src={e.urlMin} alt="" /> : <span className="sense-foto" aria-hidden="true" />}
                <span>
                  <strong>{e.nom || '(sense nom)'}</strong>
                  {e.atributs.com_lanomena && <span className="ajuda"> · «{e.atributs.com_lanomena}»</span>}
                  <br />
                  <span className="ajuda">
                    {nomTipus(e.tipus)}
                    {e.atributs.quan && ` · ${e.atributs.quan}`} · {nFotos(e.nFotos)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
