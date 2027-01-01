import { useEffect, useMemo, useState } from 'react'
import { carregaGraf } from '../api'
import { relacionats } from '../cerca'
import { deTipus } from '../inici'
import { reparteix } from '../mapa'
import { TIPUS, nomGraf } from '../text'
import Busca from './Busca'
import Mapa from './Mapa'
import Rodona from './Rodona'

/**
 * Els elements d'un tipus, per mirar-los amb ella: la foto gran i el nom que hi posa ella. Els llocs
 * també es poden mirar en un mapa. `mapa`: { mode: 'fotos' | 'mapa', zona }.
 */
export default function Tipus({ jo, tipus, text, setText, mapa, setMapa, enObrir, enNou }) {
  const [dades, setDades] = useState(null) // { elements, vincles }
  const [error, setError] = useState(null)

  useEffect(() => {
    carregaGraf(jo.id).then(setDades).catch(setError)
  }, [jo.id])

  const cerca = useMemo(() => dades && relacionats(text, dades.elements, dades.vincles), [dades, text])
  const elements = dades && deTipus(dades.elements, tipus).filter((e) => !cerca || cerca.surten.has(e.id))
  const llocs = useMemo(() => dades && reparteix(dades.elements, cerca), [dades, cerca])
  const enMapa = tipus === 'lloc' && mapa.mode === 'mapa'

  return (
    <div className="de-tipus">
      <Busca text={text} setText={setText} cerca={cerca} enCrear={enNou} />
      <h1>{TIPUS.find((t) => t.id === tipus).pl}</h1>
      {tipus === 'lloc' && (
        <div className="filtres" role="group" aria-label="Com es miren">
          {[['fotos', 'Fotos'], ['mapa', 'Mapa']].map(([mode, nom]) => (
            <button
              key={mode}
              className={mapa.mode === mode ? 'actiu' : ''}
              aria-pressed={mapa.mode === mode}
              onClick={() => setMapa((m) => ({ ...m, mode }))}
            >
              {nom}
            </button>
          ))}
        </div>
      )}
      {error && <p className="error">{error.message}</p>}
      {!elements && !error && <p className="ajuda">…</p>}
      {elements?.length === 0 && !cerca && <p className="ajuda">Encara no hi ha res.</p>}
      {/* Amb una cerca que no troba res, el mapa es queda: no s'ha de tornar a carregar en esborrar-la */}
      {enMapa && (elements?.length > 0 || cerca) && (
        <>
          <Mapa
            llocs={llocs.alMapa}
            zona={mapa.zona}
            setZona={(zona) => setMapa((m) => ({ ...m, zona }))}
            enObrir={enObrir}
          />
          {llocs.altres.length > 0 && (
            <>
              <h2>Altres llocs</h2>
              <Targetes elements={llocs.altres} enObrir={enObrir} />
            </>
          )}
        </>
      )}
      {!enMapa && elements?.length > 0 && <Targetes elements={elements} enObrir={enObrir} />}
      <button className="discret" onClick={() => enNou('')}>
        + Nou
      </button>
    </div>
  )
}

function Targetes({ elements, enObrir }) {
  return (
    <div className="targetes">
      {elements.map((e) => (
        <button key={e.id} onClick={() => enObrir(e.id)}>
          <Rodona element={e} />
          {nomGraf(e)}
        </button>
      ))}
    </div>
  )
}
