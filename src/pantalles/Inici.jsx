import { useEffect, useMemo, useState } from 'react'
import { carregaElements, carregaPendents, creaElement } from '../api'
import { TIPUS, nFotos, nomTipus, normalitza } from '../text'

// Compara sense espais: "cal enric" troba "Ca l'Enric".
const compacte = (t) => normalitza(t).replace(/ /g, '')

/** Filtre "Persones" inclou la protagonista. */
function delFiltre(e, filtre) {
  if (filtre === 'tot') return true
  if (filtre === 'persona') return e.tipus === 'persona' || e.tipus === 'protagonista'
  return e.tipus === filtre
}

/** Etapes per ordre de vida (les que no en tenen, al final); la resta, per nom. */
function ordena(a, b) {
  if (a.tipus === 'etapa' && b.tipus === 'etapa') {
    const oa = a.atributs.ordre ?? Infinity
    const ob = b.atributs.ordre ?? Infinity
    if (oa !== ob) return oa - ob
  }
  return (a.nom ?? '').localeCompare(b.nom ?? '', 'ca')
}

/**
 * Inici: cercador, filtres i llista d'elements.
 * La cerca i el filtre viuen a App perquè es conservin en tornar d'una fitxa.
 */
export default function Inici({ jo, cerca, setCerca, enObrir, enFotos, enPendents }) {
  const [elements, setElements] = useState(null)
  const [nou, setNou] = useState(null) // { nom, tipus }
  const [nPendents, setNPendents] = useState(0)
  const [error, setError] = useState(null)
  const { text, filtre } = cerca

  useEffect(() => {
    carregaElements(jo.id).then(setElements).catch(setError)
    carregaPendents(jo.id).then((p) => setNPendents(p.length)).catch(setError)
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
    // Proposa el nom que s'està buscant i el tipus del filtre
    setNou({ nom: text.trim(), tipus: filtre === 'tot' ? 'persona' : filtre })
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
      enObrir(id)
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="inici">
      <div className="cercador">
        <input
          type="search"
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
          <button onClick={enFotos}>+ Fotos</button>
          <button className={`pendents-boto${nPendents ? ' n' : ''}`} onClick={enPendents}>
            Pendents{nPendents > 0 && <span className="comptador-pendents">{nPendents}</span>}
          </button>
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
