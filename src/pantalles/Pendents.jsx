import { useCallback, useEffect, useState } from 'react'
import { carregaPendents, creaPendent, marcaFet } from '../api'
import { dia, nomTipus, qui } from '../text'

/** Tots els pendents oberts del joO, els més antics primer. Tocar l'element → la seva fitxa. */
export default function Pendents({ jo, enObrir }) {
  const [pendents, setPendents] = useState(null)
  const [nou, setNou] = useState(null) // text o null
  const [error, setError] = useState(null)

  const carrega = useCallback(() => carregaPendents(jo.id).then(setPendents).catch(setError), [jo.id])

  useEffect(() => {
    carrega()
  }, [carrega])

  async function fet(p) {
    try {
      await marcaFet(p.id)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  async function desa(e) {
    e.preventDefault()
    if (!nou?.trim()) return
    try {
      // ⚖️ Un pendent sense element: per anotar ràpid en plena conversa
      await creaPendent(jo.id, { text: nou.trim() })
      setNou(null)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="pendents-pantalla">
      <h1>Pendents</h1>
      {error && <p className="error">{error.message}</p>}

      {nou === null ? (
        <button onClick={() => setNou('')}>+ Pendent</button>
      ) : (
        <form className="botons-fila nou-pendent" onSubmit={desa}>
          <input autoFocus value={nou} placeholder="buscar fotos de la Caseta per casa" onChange={(e) => setNou(e.target.value)} />
          <button type="submit" className="principal" disabled={!nou.trim()}>
            Desa
          </button>
          <button type="button" className="discret" onClick={() => setNou(null)}>
            Cancel·la
          </button>
        </form>
      )}

      {pendents === null ? (
        <p className="ajuda">…</p>
      ) : pendents.length === 0 ? (
        <p className="ajuda">No hi ha res pendent.</p>
      ) : (
        <ul className="pendents">
          {pendents.map((p) => (
            <li key={p.id}>
              <span>
                {p.text}
                <br />
                <span className="ajuda">
                  {qui(jo, p.autor)} · {dia(p.creat)}
                </span>
                {p.node && (
                  <>
                    <br />
                    <button className="xip petit" onClick={() => enObrir(p.node.id)}>
                      {p.node.nom} <small>· {nomTipus(p.node.tipus)}</small>
                    </button>
                  </>
                )}
              </span>
              <button onClick={() => fet(p)}>Fet</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
