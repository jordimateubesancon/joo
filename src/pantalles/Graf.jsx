import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { carregaElements, carregaVincles, urls } from '../api'
import { aNom, dedueix } from '../familia'
import { anell, avanca, disposicio, llegeixPas, netejaCami, nomPas } from '../graf'
import { TIPUS, nomGraf, nomTipus, ordena } from '../text'

// Icona de cada tipus, per als elements sense foto
const ICONES = {
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',
  animal:
    'M12 20c-3 0-6-1-6-4 0-2.5 3-5 6-5s6 2.5 6 5c0 3-3 4-6 4zM4 11.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM9 7.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM15 7.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM20 11.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4z',
  lloc: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  fet: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  saber: 'M4 10h16v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 3v3M15 3v3',
  etapa: 'M5 22V3M5 4h13l-3 4 3 4H5',
}

const esProta = (e) => e.tipus === 'protagonista'
const posTipus = (e) => TIPUS.findIndex((t) => t.u === nomTipus(e.tipus))

/** Un grup es veu amb les cares dels seus: abans les fotos que un número. */
function Mosaic({ membres }) {
  const amb = membres.filter((m) => m.urlMin).slice(0, 4)
  if (!amb.length) return <Rodona element={membres[0]} />
  return (
    <span className={`rodona mosaic de${amb.length}`}>
      {amb.map((m) => (
        <img key={m.id} src={m.urlMin} alt="" draggable={false} />
      ))}
    </span>
  )
}

function Rodona({ element, url, resta }) {
  return (
    <span className="rodona">
      {resta ? (
        <strong>+{resta}</strong>
      ) : (url ?? element.urlMin) ? (
        <img src={url ?? element.urlMin} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={ICONES[element.tipus] ?? ICONES.persona} />
        </svg>
      )}
    </span>
  )
}

/**
 * Vista graf: un element al centre i els seus connectats al voltant. Tocar-ne un el porta
 * al centre; tocar el centre n'obre la fitxa. Si n'hi ha molts, van per grups (fills, amics, llocs…):
 * cada toc baixa un nivell. Cada relació surt sempre al mateix lloc (graf.js). S'obre amb la
 * protagonista, i s'hi torna amb el botó de dalt.
 * El camí viu a App perquè es conservi en tornar d'una fitxa.
 */
export default function Graf({ jo, cami, setCami, enObrir }) {
  const [dades, setDades] = useState(null) // { elements, vincles }
  const [mida, setMida] = useState(null) // amplada del llenç
  const [fotoGran, setFotoGran] = useState(null) // { id, url }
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

  useLayoutEffect(() => {
    if (!llenc.current) return
    const mesura = () => setMida(llenc.current.clientWidth)
    mesura()
    const ro = new ResizeObserver(mesura)
    ro.observe(llenc.current)
    return () => ro.disconnect()
  }, [!!arrel])

  // Amb un camí llarg, es veu sempre l'últim pas
  useEffect(() => {
    if (molla.current) molla.current.scrollLeft = molla.current.scrollWidth
    // Si s'havia baixat fins a la franja, es torna a dalt: el centre nou s'ha de veure
    if (dalt.current?.getBoundingClientRect().top < 0) {
      const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
      dalt.current.scrollIntoView({ behavior: quiet ? 'auto' : 'smooth' })
    }
  }, [pas])

  // Al centre, la foto gran: la miniatura no es veuria prou bé
  useEffect(() => {
    if (!centre?.foto) return
    let viu = true
    urls([centre.foto])
      .then(([url]) => {
        if (!url) return
        // Es canvia quan ja s'ha baixat, perquè no quedi en blanc
        const img = new Image()
        img.onload = () => viu && setFotoGran({ id: centre.id, url })
        img.src = url
      })
      .catch(console.error) // queda la miniatura
    return () => {
      viu = false
    }
  }, [centre?.id, centre?.foto])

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
      {passos.length > 1 && (
        <div className="torna">
          <button onClick={() => ves(arrel.id)}>
            <Rodona element={arrel} />
            Torna {aNom(nomGraf(arrel), arrel.atributs.genere)}
          </button>
        </div>
      )}
      <nav className="cami" aria-label="Camí" ref={molla}>
        {passos.map((p, i) =>
          // Quan hi ha el botó per tornar-hi, no cal repetir la protagonista
          i === 0 && passos.length > 1 ? null : (
          <span key={p}>
            {i > 1 && <span aria-hidden="true">›</span>}
            <button onClick={() => ves(p)} aria-current={p === pas ? 'page' : undefined}>
              {i === 0 && <Rodona element={arrel} />}
              {nomPas(p, dades.elements, dades.vincles)}
            </button>
          </span>
          ),
        )}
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
                style={{
                  '--mida': `${n.mida}px`,
                  width: n.caixa,
                  transform: `translate(${n.x - n.caixa / 2}px, ${n.y - n.mida / 2}px)`,
                }}
                onClick={() => (n.esCentre ? enObrir(n.pas) : ves(n.pas))}
              >
                {n.membres ? (
                  <Mosaic membres={n.membres} />
                ) : (
                  <Rodona
                    element={n.element}
                    resta={n.resta}
                    url={n.esCentre && fotoGran?.id === n.pas ? fotoGran.url : undefined}
                  />
                )}
                <span className="nom">{n.nom ?? nomGraf(n.element)}</span>
                {n.esCentre ? (
                  <small>{grup ? nomPas(pas, dades.elements, dades.vincles) : 'Obre la fitxa'}</small>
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
