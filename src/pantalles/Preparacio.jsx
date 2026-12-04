import { useEffect, useState } from 'react'
import { carregaFotos, carregaPortes, conversesPendents, iniciaConversa, urls } from '../api'
import { nFotos } from '../text'

const MAX_PORTES = 3

function precarrega(src) {
  return new Promise((ok) => {
    const img = new Image()
    img.onload = img.onerror = ok
    img.src = src
  })
}

export default function Preparacio({ jo, enComencar, enCompletar }) {
  const [portes, setPortes] = useState([])
  const [fotosPerId, setFotosPerId] = useState(new Map())
  const [pendents, setPendents] = useState([])
  const [presents, setPresents] = useState('')
  const [triades, setTriades] = useState([])
  const [preparant, setPreparant] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([carregaPortes(jo.id), carregaFotos(jo.id), conversesPendents(jo.id)])
      .then(([p, f, pend]) => {
        const mapa = new Map(f.map((x) => [x.id, x]))
        // Només les fotos visibles de cada porta
        setPortes(p.map((porta) => ({ ...porta, fotoIds: porta.fotoIds.filter((id) => mapa.has(id)) })))
        setFotosPerId(mapa)
        setPendents(pend)
      })
      .catch(setError)
  }, [jo.id])

  function tria(id) {
    setTriades((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < MAX_PORTES ? [...t, id] : t))
  }

  async function comenca() {
    setPreparant(true)
    try {
      const escollides = triades.map((id) => portes.find((p) => p.id === id))
      const fotos = escollides.flatMap((p) => p.fotoIds.map((id) => fotosPerId.get(id)))
      const grans = await urls(fotos.map((f) => f.ruta))
      const urlPerFoto = new Map(fotos.map((f, i) => [f.id, grans[i]]))
      await Promise.all(grans.map(precarrega)) // per si la wifi falla durant la conversa
      const conversa = await iniciaConversa(jo.id, presents.trim() || null)
      enComencar({
        conversa,
        portes: escollides.map((p) => ({
          id: p.id,
          fotos: p.fotoIds.map((id) => ({ id, url: urlPerFoto.get(id) })),
        })),
      })
    } catch (e) {
      setError(e)
      setPreparant(false)
    }
  }

  return (
    <div className="preparacio">
      {error && <p className="error">{error.message}</p>}

      {pendents.map((c) => (
        <div key={c.id} className="avis">
          <p>
            Teniu una conversa del{' '}
            {new Date(c.inici).toLocaleDateString('ca', { weekday: 'long', day: 'numeric', month: 'long' })} sense
            "com ha anat?".
          </p>
          <button onClick={() => enCompletar(c.id)}>Explica com va anar</button>
        </div>
      ))}

      <label>
        Qui hi sou avui?
        <input value={presents} placeholder="La mare i la Marta" onChange={(e) => setPresents(e.target.value)} />
      </label>

      <h2>Tria fins a {MAX_PORTES} portes</h2>
      {!portes.length && <p className="ajuda">Encara no hi ha portes. Crea-les a l'Àlbum.</p>}
      <ul className="llista-portes">
        {portes.map((p) => {
          const ordre = triades.indexOf(p.id)
          const buida = !p.fotoIds.length
          return (
            <li key={p.id} className={ordre >= 0 ? 'triada' : ''}>
              <button className="porta" disabled={buida} onClick={() => tria(p.id)}>
                <span className="num">{ordre >= 0 ? ordre + 1 : ''}</span>
                <span>
                  <strong>{p.nom}</strong>{' '}
                  <span className="ajuda">· {nFotos(p.fotoIds.length)}</span>
                  {p.atributs.nota && <span className="nota">⚠ {p.atributs.nota}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <button className="principal gran" disabled={!triades.length || preparant} onClick={comenca}>
        {preparant ? 'Preparant les fotos…' : 'Comencem'}
      </button>
    </div>
  )
}
