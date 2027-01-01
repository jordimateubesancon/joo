import { useCallback, useEffect, useState } from 'react'
import { afegeixAElement, amaga, carregaFotos, eliminaFotos, mostra, pujaFotos } from '../api'
import { accions, ambFiltre, AVIS_AMAGAR, eliminaAmbConfirmacio, esRebuig, INICI, perFiltre } from '../fotos'
import { diaFoto } from '../text'
import AvisEliminacio from './AvisEliminacio'
import FiltresFotos from './FiltresFotos'
import TriaElement from './TriaElement'
import Visor from './Visor'

const BUIT = {
  sense: 'Totes les fotos ja tenen element.',
  totes: 'Encara no hi ha fotos.',
  amagades: 'No hi ha cap foto amagada.',
}

/**
 * Pujar moltes fotos de cop i, després, dir de què són (com en un àlbum: no cal fer-ho en pujar-les).
 * Tocar fotos les tria; amb les triades: "Són de…", eliminar (si no han sortit mai enlloc) o amagar.
 * Les amagades són al seu filtre, i es poden tornar a mostrar o eliminar per sempre.
 */
export default function Fotos({ jo, enObrir, eliminacio, setEliminacio }) {
  const [fotos, setFotos] = useState(null)
  const [{ filtre, triades }, setEstat] = useState(INICI) // filtre: 'sense' (sense element) | 'totes' | 'amagades'
  const [triantElement, setTriantElement] = useState(false)
  const [visor, setVisor] = useState(null)
  const [pujant, setPujant] = useState(null) // { fet, total, errors }
  const [missatge, setMissatge] = useState(null)
  const [error, setError] = useState(null)

  const carrega = useCallback(() => carregaFotos(jo.id).then(setFotos).catch(setError), [jo.id])

  useEffect(() => {
    carrega()
  }, [carrega])

  async function puja(e) {
    const llista = [...e.target.files]
    e.target.value = ''
    if (!llista.length) return
    setPujant({ fet: 0, total: llista.length, errors: 0 })
    const errors = await pujaFotos(jo.id, llista, (fet, errors) => setPujant({ fet, total: llista.length, errors }))
    setPujant(errors ? { fet: llista.length, total: llista.length, errors } : null)
    canviaFiltre('sense')
    carrega()
  }

  const setTriades = (triades) => setEstat((e) => ({ ...e, triades }))
  const tria = (id) => setTriades(triades.includes(id) ? triades.filter((x) => x !== id) : [...triades, id])

  function canviaFiltre(nou) {
    setTriantElement(false)
    setEstat((e) => ambFiltre(e, nou))
  }

  async function sonDe(element) {
    setTriantElement(false)
    try {
      await afegeixAElement(jo.id, triades, element.id)
      setMissatge({ text: `${triades.length === 1 ? '1 foto' : `${triades.length} fotos`} a ${element.nom}.`, element })
      setTriades([])
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  const elimina = () =>
    eliminaAmbConfirmacio(fotos.filter((f) => triades.includes(f.id)), (pregunta) => confirm(pregunta), eliminaJa)

  /** Elimina i, si es talla a mitges, ho deixa apuntat per tornar-ho a provar. */
  async function eliminaJa(llista) {
    setTriades([])
    setMissatge(null)
    setEliminacio({ fotos: llista, enCurs: true })
    try {
      await eliminaFotos(llista)
      setEliminacio(null)
    } catch (err) {
      console.error(err)
      if (!esRebuig(err)) {
        // No es torna a carregar: sense connexió fallaria. De la llista surten, perquè ja les diu l'avís
        setFotos((fs) => fs && fs.filter((f) => !llista.some((x) => x.id === f.id)))
        return setEliminacio({ fotos: llista, enCurs: false })
      }
      setEliminacio(null)
      setMissatge({ text: 'No s\'ha eliminat cap foto: alguna s\'ha tornat a mostrar o ja surt en un element.' })
    }
    carrega()
  }

  async function amagaTriades() {
    if (!confirm(AVIS_AMAGAR)) return
    try {
      await amaga(triades)
      setTriades([])
    } catch (err) {
      setError(err)
    }
    carrega()
  }

  async function mostraTriades() {
    try {
      await mostra(triades)
      setTriades([])
    } catch (err) {
      setError(err)
    }
    carrega()
  }

  const avis = <AvisEliminacio eliminacio={eliminacio} enTornar={() => eliminaJa(eliminacio.fotos)} />

  if (error)
    return (
      <>
        {avis}
        <p className="error">{error.message}</p>
      </>
    )
  if (!fotos) return <p className="ajuda">…</p>

  const grups = perFiltre(fotos)
  const visibles = grups[filtre]
  const pot = accions(filtre, fotos, triades)
  const ocupat = !!eliminacio // d'una en una: abans cal acabar la que hi ha

  return (
    <div className="fotos">
      {visor !== null && <Visor fotos={visibles} inici={visor} enTancar={() => setVisor(null)} />}
      <h1>Fotos</h1>

      <div className="botons-fila fotos-accions">
        <label className="boto principal">
          + Puja fotos
          <input type="file" accept="image/*" multiple hidden onChange={puja} disabled={!!pujant} />
        </label>
        {pujant && (
          <span className="ajuda">
            {pujant.fet < pujant.total ? `Pujant ${pujant.fet + 1} de ${pujant.total}…` : `${pujant.errors} no s'han pogut pujar.`}
          </span>
        )}
      </div>

      <FiltresFotos grups={grups} filtre={filtre} enTriar={canviaFiltre} />

      {avis}

      {missatge && (
        <p className="avis">
          {missatge.text}{' '}
          {missatge.element && (
            <button className="discret" onClick={() => enObrir(missatge.element.id)}>
              Obre la fitxa
            </button>
          )}
        </p>
      )}

      {/* Accions amb les triades */}
      {triades.length > 0 && (
        <div className="accions-triades">
          {triantElement ? (
            <TriaElement jo={jo} enTriar={sonDe} enCancelar={() => setTriantElement(false)} />
          ) : (
            <div className="botons-fila">
              {pot.includes('sonDe') && (
                <button className="principal" onClick={() => setTriantElement(true)}>
                  Són de… ({triades.length})
                </button>
              )}
              {pot.includes('elimina') && (
                <button className="perill" onClick={elimina} disabled={ocupat}>
                  Elimina
                </button>
              )}
              {pot.includes('amaga') && <button onClick={amagaTriades}>Amaga</button>}
              {pot.includes('mostra') && (
                <button className="principal" onClick={mostraTriades}>
                  {triades.length === 1 ? 'Torna-la a mostrar' : `Torna-les a mostrar (${triades.length})`}
                </button>
              )}
              {pot.includes('eliminaSempre') && (
                <button className="perill" onClick={elimina} disabled={ocupat}>
                  Elimina per sempre
                </button>
              )}
              <button className="discret" onClick={() => setTriades([])}>
                Cap
              </button>
            </div>
          )}
        </div>
      )}

      {visibles.length === 0 ? (
        <p className="ajuda">{BUIT[filtre]}</p>
      ) : (
        <div className="graella">
          {visibles.map((f, i) => (
            <div key={f.id} className={`foto-casella${triades.includes(f.id) ? ' triada' : ''}`}>
              <button className="foto" onClick={() => tria(f.id)} aria-pressed={triades.includes(f.id)} aria-label="Tria la foto">
                <img src={f.urlMin} alt="" loading="lazy" />
                {triades.includes(f.id) && <span className="num">{triades.indexOf(f.id) + 1}</span>}
                {f.data_foto && <span className="etiqueta">{diaFoto(f.data_foto)}</span>}
              </button>
              <button className="amplia" aria-label="Mira-la gran" onClick={() => setVisor(i)}>
                ⤢
              </button>
              {f.elements.length > 0 && (
                <span className="de-qui">{f.elements.map((e) => e.nom).join(' · ')}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
