import { useEffect, useState } from 'react'
import { carregaGraf } from '../api'
import { relacionats } from '../cerca'
import { deTipus } from '../inici'
import { TIPUS, nomGraf } from '../text'
import Busca from './Busca'
import Rodona from './Rodona'

/** Els elements d'un tipus, per mirar-los amb ella: la foto gran i el nom que hi posa ella. */
export default function Tipus({ jo, tipus, text, setText, enObrir, enNou }) {
  const [dades, setDades] = useState(null) // { elements, vincles }
  const [error, setError] = useState(null)

  useEffect(() => {
    carregaGraf(jo.id).then(setDades).catch(setError)
  }, [jo.id])

  const cerca = dades && relacionats(text, dades.elements, dades.vincles)
  const elements = dades && deTipus(dades.elements, tipus).filter((e) => !cerca || cerca.surten.has(e.id))

  return (
    <div className="de-tipus">
      <Busca text={text} setText={setText} cerca={cerca} enCrear={enNou} />
      <h1>{TIPUS.find((t) => t.id === tipus).pl}</h1>
      {error && <p className="error">{error.message}</p>}
      {!elements && !error && <p className="ajuda">…</p>}
      {elements?.length === 0 && !cerca && <p className="ajuda">Encara no hi ha res.</p>}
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
      <button className="discret" onClick={() => enNou('')}>
        + Nou
      </button>
    </div>
  )
}
