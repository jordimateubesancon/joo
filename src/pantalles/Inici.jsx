import { useEffect, useRef, useState } from 'react'
import { carregaElements, carregaVincles } from '../api'
import { dedueix } from '../familia'
import { disposicio } from '../graf'
import { grupsInici } from '../inici'
import { nomGraf } from '../text'
import { Mosaic, estilNode, useAmplada, useFotoGran } from './llenc'
import Rodona from './Rodona'

/**
 * Inici: la protagonista al centre i, al voltant, què hi ha a joO. Es mira amb ella: el
 * número és petit, i el que és de gestió queda a baix.
 */
export default function Inici({ jo, enCercar, enTipus, enObrir, enNou, enFotos, enPendents }) {
  const [dades, setDades] = useState(null) // { prota, grups }
  const [error, setError] = useState(null)
  const llenc = useRef(null)

  useEffect(() => {
    Promise.all([carregaElements(jo.id), carregaVincles(jo.id)])
      .then(([elements, vincles]) =>
        setDades({
          prota: elements.find((e) => e.tipus === 'protagonista'),
          grups: grupsInici(elements, [...vincles, ...dedueix(vincles)]),
        }),
      )
      .catch(setError)
  }, [jo.id])

  const prota = dades?.prota
  const ample = useAmplada(llenc, !!prota)
  const url = useFotoGran(prota)
  const d = ample && prota ? disposicio(ample, dades.grups) : null

  return (
    <div className="graf inici">
      <button className="busca" onClick={enCercar}>
        Busca…
      </button>

      {error && <p className="error">{error.message}</p>}
      {!dades && !error && <p className="ajuda">…</p>}
      {dades && !prota && <p className="ajuda">No s'ha trobat la protagonista d'aquest joO.</p>}

      {prota && (
        <div className="llenc" ref={llenc} style={d ? { height: d.alt } : undefined}>
          {d && (
            <>
              <svg className="linies" aria-hidden="true">
                {d.llocs.map((l, i) => (
                  <line key={i} x1={d.centre.x} y1={d.centre.y} x2={l.x} y2={l.y} />
                ))}
              </svg>
              {dades.grups.map((g, i) => (
                <button
                  key={g.id}
                  className="node"
                  style={estilNode({ ...d.llocs[i], mida: d.node })}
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
        <button className="discret" onClick={enNou}>
          + Nou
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
