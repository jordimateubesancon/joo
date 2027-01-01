import { useEffect, useState } from 'react'
import { cercaLloc, posicioDe, proposta } from '../mapa'
import { AVIS_MAPA, VISTA_GENERAL, useMapa } from './llencMapa'

const DE_PROP = 14 // apropament per veure un lloc concret

/**
 * On és un lloc, per a «Edita»: es toca el mapa, es busca un nom o s'accepta el que diuen les fotos,
 * i es confirma. `enDesar(posicio | null)` ho desa de seguida, a part de les altres dades.
 */
export default function PosaPosicio({ element, enDesar }) {
  const [obert, setObert] = useState(null) // null: encara no s'ha tocat res
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(false)
  const posicio = posicioDe(element)
  const deFotos = posicio ? null : proposta(element.fotos)

  async function desa(nova) {
    setDesant(true)
    setError(false)
    try {
      await enDesar(nova)
      setObert(false)
    } catch (err) {
      console.error(err)
      setError(true)
    }
    setDesant(false)
  }

  return (
    <section>
      <h2>Al mapa</h2>
      {/* Si les fotos ja ho diuen, surt obert: es confirma amb un sol toc */}
      {(obert ?? !!deFotos) ? (
        <TriaPunt posicio={posicio} deFotos={deFotos} desant={desant} enTriar={desa} enCancelar={() => setObert(false)} />
      ) : (
        <div className="botons-fila">
          <button type="button" onClick={() => setObert(true)}>
            {posicio ? 'Mira-ho o corregeix-ho' : '+ Posa\'l al mapa'}
          </button>
          {posicio && (
            <button type="button" className="discret" onClick={() => desa(null)} disabled={desant}>
              Treu del mapa
            </button>
          )}
        </div>
      )}
      {error && <p className="error">No s'ha pogut desar. Torna-ho a provar.</p>}
    </section>
  )
}

/** El mapa per tocar-hi. El punt és provisional fins que es confirma. */
function TriaPunt({ posicio, deFotos, desant, enTriar, enCancelar }) {
  const { ref, llenc, falla } = useMapa()
  const [punt, setPunt] = useState(null) // el que s'ha tocat o triat de la cerca
  const nou = punt ?? deFotos
  const marcat = nou ?? posicio

  useEffect(() => {
    if (!llenc) return
    const { mapa } = llenc
    if (marcat) mapa.setView([marcat.lat, marcat.lon], DE_PROP)
    else mapa.setView(VISTA_GENERAL.centre, VISTA_GENERAL.zoom)
    mapa.on('click', (e) => setPunt({ lat: e.latlng.wrap().lat, lon: e.latlng.wrap().lng }))
  }, [llenc])

  useEffect(() => {
    if (!llenc || !marcat) return
    const marca = llenc.L.circleMarker([marcat.lat, marcat.lon], {
      radius: 12, color: '#fff', weight: 3, fillColor: '#b5562e', fillOpacity: 1, interactive: false,
    }).addTo(llenc.mapa)
    return () => marca.remove()
  }, [llenc, marcat?.lat, marcat?.lon])

  function ves({ lat, lon }) {
    setPunt({ lat, lon })
    llenc?.mapa.setView([lat, lon], DE_PROP)
  }

  return (
    <>
      <Cerca enTriar={ves} />
      <p className="ajuda">
        {deFotos && !punt
          ? 'Les fotos diuen que és aquí. Si no ho és, toca on és.'
          : 'Acosta\'t amb els dits o amb + i toca on és.'}
      </p>
      <div className="mapa" ref={ref} />
      {falla && <p className="ajuda" role="status">{AVIS_MAPA}</p>}
      <div className="botons-fila mapa-accions">
        <button type="button" className="principal" onClick={() => enTriar(nou)} disabled={!nou || desant}>
          Posa-l'hi aquí
        </button>
        <button type="button" className="discret" onClick={enCancelar} disabled={desant}>
          Cancel·la
        </button>
      </div>
    </>
  )
}

/** Per anar a la zona escrivint-ne el nom. El camp surt buit: el nom del lloc no s'envia mai sol. */
function Cerca({ enTriar }) {
  const [text, setText] = useState('')
  const [buscant, setBuscant] = useState(false)
  const [resultats, setResultats] = useState(null)
  const [error, setError] = useState(null)

  async function busca(e) {
    e.preventDefault()
    setBuscant(true)
    setResultats(null)
    setError(null)
    try {
      setResultats(await cercaLloc(text))
    } catch (err) {
      setError(err)
    }
    setBuscant(false)
  }

  return (
    <div className="mapa-cerca">
      <form className="botons-fila" onSubmit={busca}>
        <input
          type="search"
          aria-label="Busca al mapa"
          placeholder="un poble, una platja…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={buscant || !text.trim()}>
          Busca
        </button>
      </form>
      {buscant && <p className="ajuda" role="status">Buscant…</p>}
      {error && <p className="ajuda" role="status">{error.message} Pots tocar el mapa igualment.</p>}
      {resultats?.length === 0 && <p className="ajuda" role="status">No s'ha trobat. Prova-ho amb un altre nom o toca el mapa.</p>}
      {resultats?.length > 0 && (
        <>
          <ul>
            {resultats.map((r) => (
              <li key={`${r.nom} ${r.lat} ${r.lon}`}>
                <button
                  type="button"
                  onClick={() => {
                    setResultats(null)
                    enTriar(r)
                  }}
                >
                  {r.nom}
                </button>
              </li>
            ))}
          </ul>
          <p className="ajuda">© OpenStreetMap contributors</p>
        </>
      )}
    </div>
  )
}
