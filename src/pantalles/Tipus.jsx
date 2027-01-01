import { useEffect, useState } from 'react'
import { carregaElements } from '../api'
import { deTipus } from '../inici'
import { TIPUS, nomGraf } from '../text'
import Rodona from './Rodona'

/** Els elements d'un tipus, per mirar-los amb ella: la foto gran i el nom que hi posa ella. */
export default function Tipus({ jo, tipus, enObrir, enNou }) {
  const [elements, setElements] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    carregaElements(jo.id)
      .then((tots) => setElements(deTipus(tots, tipus)))
      .catch(setError)
  }, [jo.id, tipus])

  return (
    <div className="de-tipus">
      <h1>{TIPUS.find((t) => t.id === tipus).pl}</h1>
      {error && <p className="error">{error.message}</p>}
      {!elements && !error && <p className="ajuda">…</p>}
      {elements?.length === 0 && <p className="ajuda">Encara no hi ha res.</p>}
      {elements?.length > 0 && (
        <div className="targetes">
          {elements.map((e) => (
            <button key={e.id} onClick={() => enObrir(e.id)}>
              <Rodona element={e} />
              {nomGraf(e)}
            </button>
          ))}
        </div>
      )}
      <button className="discret" onClick={enNou}>
        + Nou
      </button>
    </div>
  )
}
