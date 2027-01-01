import { useEffect, useMemo, useRef, useState } from 'react'
import { carregaElements, carregaVincles } from '../api'
import { dedueix } from '../familia'
import { anell, avanca, disposicio, llegeixPas, netejaCami, nomPas } from '../graf'
import { TIPUS, nomGraf, nomTipus, ordena } from '../text'
import { Mosaic, estilNode, useAmplada, useFotoGran } from './llenc'
import Rodona from './Rodona'

const esProta = (e) => e.tipus === 'protagonista'
const posTipus = (e) => TIPUS.findIndex((t) => t.u === nomTipus(e.tipus))

/**
 * Vista graf: un element al centre i els seus connectats al voltant. Tocar-ne un el porta
 * al centre; tocar el centre n'obre la vista. Si n'hi ha molts, van per grups (fills, amics, llocs…):
 * cada toc baixa un nivell. Cada relació surt sempre al mateix lloc (graf.js). S'obre amb la
 * protagonista, i s'hi torna pel camí de dalt, on sempre és la primera.
 * El camí viu a App perquè es conservi en tornar d'una fitxa.
 */
export default function Graf({ jo, cami, setCami, enObrir }) {
  const [dades, setDades] = useState(null) // { elements, vincles }
  const [error, setError] = useState(null)
  const llenc = useRef(null)
  const molla = useRef(null)
  const dalt = useRef(null)

  useEffect(() => {
    Promise.all([carregaElements(jo.id), carregaVincles(jo.id)])
      .then(([tots, vincles]) => {
        const elements = tots
          .filter((e) => e.tipus === 'protagonista' || !e.atributs.no_graf)
          .sort((a, b) => esProta(b) - esProta(a) || posTipus(a) - posTipus(b) || ordena(a, b))
        setDades({ elements, vincles: [...vincles, ...dedueix(vincles)] })
      })
      .catch(setError)
  }, [jo.id])

  const perId = useMemo(() => new Map(dades?.elements.map((e) => [e.id, e])), [dades])
  const arrel = dades?.elements.find((e) => e.tipus === 'protagonista')
  const passos = arrel ? netejaCami(cami, arrel.id, perId) : []
  const pas = passos.at(-1)
  const centre = pas && perId.get(llegeixPas(pas).id)
  const mida = useAmplada(llenc, !!arrel)

  // Amb un camí llarg, es veu sempre l'últim pas (la protagonista queda fixa a l'esquerra)
  useEffect(() => {
    if (molla.current) molla.current.scrollLeft = molla.current.scrollWidth
    // Si s'havia baixat fins a la franja, es torna a dalt: el centre nou s'ha de veure
    if (dalt.current?.getBoundingClientRect().top < 0) {
      const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
      dalt.current.scrollIntoView({ behavior: quiet ? 'auto' : 'smooth' })
    }
  }, [pas])

  const urlCentre = useFotoGran(centre)

  if (error) return <p className="error">{error.message}</p>
  if (!dades) return <p className="ajuda">…</p>
  if (!arrel) return <p className="ajuda">No s'ha trobat la protagonista d'aquest joO.</p>

  const { grup } = llegeixPas(pas)
  const voltant = anell(pas, dades.elements, dades.vincles)
  const d = mida ? disposicio(mida, voltant) : null
  const ves = (p) => setCami(avanca(passos, p))

  // El centre i el voltant són la mateixa llista, en un ordre que no canvia: així cada
  // node es mou cap al seu lloc nou (transició CSS) en lloc de tornar-se a crear.
  const nodes = d && [
    ...voltant.map((v, i) => ({ ...v, ...d.llocs[i], mida: d.node })),
    { pas: centre.id, element: centre, ...d.centre, caixa: d.centre.mida + 12, esCentre: true },
  ].sort((a, b) => dades.elements.indexOf(a.element) - dades.elements.indexOf(b.element))

  return (
    <div className={`graf${passos.length > 1 ? '' : ' inici'}`} ref={dalt}>
      <nav className="cami" aria-label="Camí" ref={molla}>
        {passos.map((p, i) => (
          <span key={p} className={i ? '' : 'arrel'}>
            {i > 0 && <span aria-hidden="true">›</span>}
            <button onClick={() => ves(p)} aria-current={p === pas ? 'page' : undefined}>
              {i === 0 && <Rodona element={arrel} />}
              {nomPas(p, dades.elements, dades.vincles)}
            </button>
          </span>
        ))}
      </nav>

      <div className="llenc" ref={llenc} style={d ? { height: d.alt } : undefined}>
        {d && (
          <>
            {d.franja !== null && <div className="franja" style={{ top: d.franja }} />}
            <svg key={pas} className="linies" aria-hidden="true">
              {d.llocs.map(
                (l, i) =>
                  voltant[i].zona !== 'franja' && <line key={i} x1={d.centre.x} y1={d.centre.y} x2={l.x} y2={l.y} />,
              )}
            </svg>
            {nodes.map((n) => (
              <button
                key={n.pas}
                className={`node${n.esCentre ? ' centre' : passos.includes(n.pas) ? ' vist' : ''}${n.zona === 'franja' ? ' a-part' : ''}`}
                style={estilNode(n)}
                onClick={() => (n.esCentre ? enObrir(n.pas) : ves(n.pas))}
              >
                {n.membres ? (
                  <Mosaic membres={n.membres} />
                ) : (
                  <Rodona
                    element={n.element}
                    resta={n.resta}
                    url={n.esCentre ? urlCentre : undefined}
                  />
                )}
                <span className="nom">{n.nom ?? nomGraf(n.element)}</span>
                {n.esCentre ? (
                  <small>{grup ? nomPas(pas, dades.elements, dades.vincles) : 'Obre'}</small>
                ) : (
                  n.vincle && <small>{n.vincle}</small>
                )}
              </button>
            ))}
          </>
        )}
      </div>
      {voltant.length === 0 && <p className="ajuda">Encara no hi ha res connectat. Es connecta des de la fitxa.</p>}
    </div>
  )
}
