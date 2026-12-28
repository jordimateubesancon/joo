import { useCallback, useEffect, useState } from 'react'
import { afegeixFotos, carregaElements, carregaFitxa, carregaNotes } from '../api'
import { elNom } from '../familia'
import { nomGraf } from '../text'
import { entreCometes, seccions } from '../vista'
import Anota from './Anota'
import Rodona, { ICONES } from './Rodona'
import Visor from './Visor'

const MAX_NOTES = 3

/** "la Nicole" → "La Nicole": el nom encapçala la pantalla. */
const majuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * Un element, per mirar-lo amb ella: sempre en el mateix ordre (fotos, nom, el que en diu
 * ella, com es fa, persones i la resta) i sense res del que és buit. Aquí només s'anota i
 * s'afegeixen fotos; les notes de la família, els pendents i tota la resta són a «Edita».
 */
export default function Vista({ jo, id, enObrir }) {
  const [dades, setDades] = useState(null) // { fitxa, seves, prota }
  const [visor, setVisor] = useState(null) // índex de la foto oberta
  const [totes, setTotes] = useState(false) // totes les notes, no només les primeres
  const [anotant, setAnotant] = useState(false)
  const [pujant, setPujant] = useState(null) // { fet, total, errors }
  const [avis, setAvis] = useState(null)
  const [error, setError] = useState(null)

  const carrega = useCallback(async () => {
    try {
      const [fitxa, notes, elements] = await Promise.all([carregaFitxa(id), carregaNotes(id), carregaElements(jo.id)])
      // Els connectats, amb la seva miniatura
      const mins = new Map(elements.map((e) => [e.id, e.urlMin]))
      const connectats = fitxa.connectats.map((c) => ({ ...c, urlMin: mins.get(c.id) }))
      setDades({
        fitxa: { ...fitxa, connectats },
        seves: notes.filter((n) => n.ho_diu_ella),
        prota: elements.find((e) => e.tipus === 'protagonista'),
      })
    } catch (err) {
      setError(err)
    }
  }, [id, jo.id])

  useEffect(() => {
    window.scrollTo(0, 0)
    carrega()
  }, [carrega])

  if (error) return <p className="error">{error.message}</p>
  if (!dades) return <p className="ajuda">…</p>

  const { fitxa, seves, prota } = dades
  const { fotos, atributs } = fitxa
  const { persones, altres } = seccions(fitxa, fitxa.connectats)
  const on = fitxa.on && !fitxa.on.atributs?.no_graf ? fitxa.on : null
  const notes = totes ? seves : seves.slice(0, MAX_NOTES)
  // Sota la principal, tres caselles: si no hi caben totes, l'última diu quantes en queden
  const petites = fotos.slice(1, fotos.length > 4 ? 3 : 4)
  const resta = fotos.length - 1 - petites.length

  async function puja(e) {
    const llista = [...e.target.files]
    e.target.value = ''
    if (!llista.length) return
    const ordre = fotos.length ? Math.max(...fotos.map((f) => f.ordre)) + 1 : 0
    setAvis(null)
    setPujant({ fet: 0, total: llista.length })
    const errors = await afegeixFotos(jo.id, id, llista, ordre, (fet) => setPujant({ fet, total: llista.length }))
    setPujant(null)
    if (errors) setAvis(errors === 1 ? '1 foto no s\'ha pogut pujar.' : `${errors} fotos no s'han pogut pujar.`)
    carrega()
  }

  return (
    <article className={`vista${fitxa.tipus === 'persona' || fitxa.tipus === 'protagonista' ? ' de-persona' : ''}`}>
      {visor !== null && <Visor fotos={fotos} inici={visor} enTancar={() => setVisor(null)} />}

      <div className="v-fotos">
        {fotos.length ? (
          <button className="v-principal" onClick={() => setVisor(0)} aria-label="Foto principal, en gran">
            <img src={fotos[0].url} alt="" />
          </button>
        ) : (
          <div className="v-sense">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICONES[fitxa.tipus] ?? ICONES.persona} />
            </svg>
          </div>
        )}
        {petites.length > 0 && (
          <div className="v-petites">
            {petites.map((f, i) => (
              <button key={f.vincle} onClick={() => setVisor(i + 1)} aria-label={`Foto ${i + 2}, en gran`}>
                <img src={f.urlMin} alt="" />
              </button>
            ))}
            {resta > 0 && (
              <button onClick={() => setVisor(petites.length + 1)} aria-label={`${resta} fotos més`}>
                +{resta}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="v-text">
        <header>
          <h1>{majuscula(nomGraf(fitxa))}</h1>
          {(atributs.quan || on) && (
            <p className="v-quan">
              {atributs.quan}
              {atributs.quan && on && ' · '}
              {on && <button onClick={() => enObrir(on.id)}>{nomGraf(on)}</button>}
            </p>
          )}
        </header>

        {seves.length > 0 && (
          <section className="v-diu">
            <h2>Ho diu {prota ? elNom(nomGraf(prota), prota.atributs.genere) : 'ella'}</h2>
            {notes.map((n) => (
              <p key={n.id}>{entreCometes(n.text)}</p>
            ))}
            {seves.length > notes.length && <button onClick={() => setTotes(true)}>Més ({seves.length - notes.length})</button>}
          </section>
        )}

        {fitxa.tipus === 'saber' && atributs.text && (
          <section>
            <h2>Com es fa</h2>
            <p className="v-com">{atributs.text}</p>
          </section>
        )}

        {persones.length > 0 && (
          <div className={persones.length > 1 ? 'v-grups' : undefined}>
            {persones.map(({ titol, membres }) => (
              <section key={titol}>
                <h2>{titol}</h2>
                <div className="v-gent">
                  {membres.map(({ element: e, paraula }) => (
                    <button key={e.id} className={e.tipusElement === 'protagonista' ? 'prota' : ''} onClick={() => enObrir(e.id)}>
                      <Rodona element={{ ...e, tipus: e.tipusElement }} />
                      <span>{nomGraf(e)}</span>
                      {paraula && <small>{paraula}</small>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {altres.length > 0 && (
          <section>
            <h2>També hi surt</h2>
            <div className="v-altres">
              {altres.map(({ element: e, paraula }) => (
                <button key={e.id} onClick={() => enObrir(e.id)}>
                  <Rodona element={{ ...e, tipus: e.tipusElement }} />
                  <span>
                    {nomGraf(e)}
                    {paraula && <small>{paraula}</small>}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {anotant ? (
          <Anota
            jo={jo}
            element={fitxa}
            connectats={fitxa.connectats}
            enDesar={() => {
              setAnotant(false)
              setAvis('Desat.')
              carrega()
            }}
            enCancelar={() => setAnotant(false)}
          />
        ) : (
          <div className="v-barra">
            {(avis || pujant) && (
              <p className="ajuda" role="status">
                {pujant ? `Pujant ${Math.min(pujant.fet + 1, pujant.total)} de ${pujant.total}…` : avis}
              </p>
            )}
            <button
              className="principal"
              onClick={() => {
                setAvis(null)
                setAnotant(true)
              }}
            >
              Anota
            </button>
            <label className="boto">
              + Fotos
              <input type="file" accept="image/*" multiple hidden onChange={puja} disabled={!!pujant} />
            </label>
          </div>
        )}
      </div>
    </article>
  )
}
