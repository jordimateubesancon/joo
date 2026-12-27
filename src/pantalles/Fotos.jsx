import { useCallback, useEffect, useState } from 'react'
import { afegeixAElement, amaga, carregaFotos, eliminaFotos, pujaFotos } from '../api'
import { diaFoto } from '../text'
import TriaElement from './TriaElement'
import Visor from './Visor'

/**
 * Pujar moltes fotos de cop i, després, dir de què són (com en un àlbum: no cal fer-ho en pujar-les).
 * Tocar fotos les tria; amb les triades: "Són de…", eliminar (si no surten enlloc) o amagar.
 */
export default function Fotos({ jo, enObrir }) {
  const [fotos, setFotos] = useState(null)
  const [filtre, setFiltre] = useState('sense') // 'sense' (sense element) | 'totes'
  const [triades, setTriades] = useState([])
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
    setFiltre('sense')
    carrega()
  }

  const tria = (id) => setTriades((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))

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

  async function elimina() {
    const n = triades.length
    if (!confirm(`${n === 1 ? 'Vols eliminar aquesta foto' : `Vols eliminar aquestes ${n} fotos`}? No es podran recuperar.`)) return
    try {
      await eliminaFotos(triades)
      setTriades([])
    } catch (err) {
      setError(err)
    }
    carrega()
  }

  async function amagaTriades() {
    if (!confirm('Les fotos triades deixaran de sortir, però no s\'esborren. D\'acord?')) return
    try {
      await amaga(triades)
      setTriades([])
    } catch (err) {
      setError(err)
    }
    carrega()
  }

  if (error) return <p className="error">{error.message}</p>
  if (!fotos) return <p className="ajuda">…</p>

  const visibles = filtre === 'sense' ? fotos.filter((f) => f.elements.length === 0) : fotos
  const nSense = fotos.filter((f) => f.elements.length === 0).length
  // Només es pot eliminar el que no surt a cap element (fotos pujades per error)
  const esPotEliminar = triades.length > 0 && triades.every((id) => fotos.find((f) => f.id === id)?.elements.length === 0)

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

      <div className="filtres" role="group" aria-label="Quines fotos">
        <button className={filtre === 'sense' ? 'actiu' : ''} aria-pressed={filtre === 'sense'} onClick={() => setFiltre('sense')}>
          Per dir de què són ({nSense})
        </button>
        <button className={filtre === 'totes' ? 'actiu' : ''} aria-pressed={filtre === 'totes'} onClick={() => setFiltre('totes')}>
          Totes ({fotos.length})
        </button>
      </div>

      {missatge && (
        <p className="avis">
          {missatge.text}{' '}
          <button className="discret" onClick={() => enObrir(missatge.element.id)}>
            Obre la fitxa
          </button>
        </p>
      )}

      {/* Accions amb les triades */}
      {triades.length > 0 && (
        <div className="accions-triades">
          {triantElement ? (
            <TriaElement jo={jo} enTriar={sonDe} enCancelar={() => setTriantElement(false)} />
          ) : (
            <div className="botons-fila">
              <button className="principal" onClick={() => setTriantElement(true)}>
                Són de… ({triades.length})
              </button>
              {esPotEliminar ? (
                <button className="perill" onClick={elimina}>
                  Elimina
                </button>
              ) : (
                <button onClick={amagaTriades}>Amaga</button>
              )}
              <button className="discret" onClick={() => setTriades([])}>
                Cap
              </button>
            </div>
          )}
        </div>
      )}

      {visibles.length === 0 ? (
        <p className="ajuda">{filtre === 'sense' ? 'Totes les fotos ja tenen element.' : 'Encara no hi ha fotos.'}</p>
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
