import { useEffect, useRef, useState } from 'react'
import { carregaGraf } from '../api'
import { relacionats } from '../cerca'
import { grupsInici, petals } from '../inici'
import { nomGraf } from '../text'
import Busca from './Busca'
import { Mosaic, estilNode, useAmplada, useFotoGran } from './llenc'
import Rodona from './Rodona'

/**
 * Inici: la protagonista al centre i, al voltant, què hi ha a joO. Es mira amb ella: el
 * número és petit, i el que és de gestió queda a baix. En buscar, només queden els grups amb
 * alguna cosa que hi té relació.
 */
export default function Inici({ jo, text, setText, enTipus, enObrir, enNou, enTot, enFotos, enPendents }) {
  const [dades, setDades] = useState(null) // { elements, vincles }
  const [error, setError] = useState(null)
  const llenc = useRef(null)

  useEffect(() => {
    carregaGraf(jo.id).then(setDades).catch(setError)
  }, [jo.id])

  const prota = dades?.elements.find((e) => e.tipus === 'protagonista')
  const cerca = dades && relacionats(text, dades.elements, dades.vincles)
  const ample = useAmplada(llenc, !!prota)
  const url = useFotoGran(prota)
  const d = ample && prota ? petals(ample) : null
  // Buscant, un grup sense res no surt, però els altres no es mouen
  const grups = d
    ? grupsInici(dades.elements, dades.vincles, cerca)
        .map((g, i) => ({ ...g, ...d.llocs[i], mida: d.node }))
        .filter((g) => !cerca || g.membres.length)
    : []

  return (
    <div className="graf inici">
      <Busca text={text} setText={setText} cerca={cerca} enCrear={enNou} />

      {error && <p className="error">{error.message}</p>}
      {!dades && !error && <p className="ajuda">…</p>}
      {dades && !prota && <p className="ajuda">No s'ha trobat la protagonista d'aquest joO.</p>}

      {prota && (
        <div className="llenc" ref={llenc} style={d ? { height: d.alt } : undefined}>
          {d && (
            <>
              <svg className="linies" aria-hidden="true">
                {grups.map((g) => (
                  <line key={g.id} x1={d.centre.x} y1={d.centre.y} x2={g.x} y2={g.y} />
                ))}
              </svg>
              {grups.map((g) => (
                <button
                  key={g.id}
                  className="node"
                  style={estilNode(g)}
                  onClick={() => enTipus(g.id)}
                >
                  {g.membres.length ? <Mosaic membres={g.membres} /> : <Rodona element={{ tipus: g.id }} />}
                  <span className="nom">{g.nom}</span>
                  {g.membres.length > 0 && <small>{g.membres.length}</small>}
                </button>
              ))}
              <button
                className="node centre"
                style={estilNode({ ...d.centre, caixa: d.centre.mida + 12 })}
                onClick={() => enObrir(prota.id)}
              >
                <Rodona element={prota} url={url} />
                <span className="nom">{nomGraf(prota)}</span>
              </button>
            </>
          )}
        </div>
      )}

      <div className="botons-fila gestio">
        <button className="discret" onClick={() => enNou('')}>
          + Nou
        </button>
        <button className="discret" onClick={enTot}>
          Tot
        </button>
        <button className="discret" onClick={enFotos}>
          Fotos
        </button>
        <button className="discret" onClick={enPendents}>
          Pendents
        </button>
      </div>
    </div>
  )
}
