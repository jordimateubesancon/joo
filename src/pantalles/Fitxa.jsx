import { useCallback, useEffect, useState } from 'react'
import { afegeixFotos, carregaEtapes, carregaFitxa, desaElement, intercanviaOrdre, posaLloc } from '../api'
import { nFotos, nomTipus } from '../text'
import TriaElement from './TriaElement'
import Visor from './Visor'

// Camps de text de la fitxa: [clau, etiqueta, ajuda]
const CAMPS = [
  ['com_lanomena', 'Com l\'anomena ella', 'la iaia, el poble…'],
  ['quan', 'Quan', '2013 · estiu del 2013 · quan era petita'],
]
const AMB_LLOC = ['fet', 'persona', 'protagonista']

/** Com es llegeix un vincle des d'aquesta fitxa. */
function etiquetaVincle(c) {
  if (c.tipus === 'on' && c.sentit === 'entra') return 'aquí'
  return c.tipus
}

export default function Fitxa({ jo, id, enObrir }) {
  const [fitxa, setFitxa] = useState(null)
  const [form, setForm] = useState(null) // { nom, com_lanomena, quan, text }
  const [desant, setDesant] = useState(false)
  const [etapes, setEtapes] = useState([])
  const [visor, setVisor] = useState(null) // índex de la foto oberta
  const [pujant, setPujant] = useState(null) // { fet, total, errors }
  const [triantLloc, setTriantLloc] = useState(false)
  const [error, setError] = useState(null)

  const carrega = useCallback(async () => {
    try {
      const f = await carregaFitxa(id)
      setFitxa(f)
      setForm({ nom: f.nom ?? '', text: '', ...pickCamps(f.atributs) })
      if (f.tipus === 'etapa') setEtapes(await carregaEtapes(jo.id))
    } catch (err) {
      setError(err)
    }
  }, [id, jo.id])

  useEffect(() => {
    setFitxa(null)
    setVisor(null)
    setTriantLloc(false)
    carrega()
  }, [carrega])

  if (error) return <p className="error">{error.message}</p>
  if (!fitxa) return <p className="ajuda">…</p>

  const canviat =
    form.nom !== (fitxa.nom ?? '') ||
    Object.entries(pickCamps(fitxa.atributs)).some(([k, v]) => (form[k] ?? '') !== v)

  async function desa(e) {
    e.preventDefault()
    if (!form.nom.trim()) return
    setDesant(true)
    try {
      const { nom, ...camps } = form
      const atributs = { ...fitxa.atributs }
      for (const [k, v] of Object.entries(camps)) {
        if (v.trim()) atributs[k] = v.trim()
        else delete atributs[k]
      }
      await desaElement(id, { nom: nom.trim(), atributs })
      await carrega()
    } catch (err) {
      setError(err)
    }
    setDesant(false)
  }

  async function puja(e) {
    const llista = [...e.target.files]
    e.target.value = ''
    if (!llista.length) return
    const ordre = fitxa.fotos.length ? Math.max(...fitxa.fotos.map((f) => f.ordre)) + 1 : 0
    setPujant({ fet: 0, total: llista.length, errors: 0 })
    const errors = await afegeixFotos(jo.id, id, llista, ordre, (fet, errors) =>
      setPujant({ fet, total: llista.length, errors }),
    )
    setPujant(errors ? { fet: llista.length, total: llista.length, errors } : null)
    carrega()
  }

  async function canviaLloc(lloc) {
    setTriantLloc(false)
    try {
      await posaLloc(jo.id, id, fitxa.on?.vincle, lloc?.id ?? null)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  async function mouEtapa(d) {
    const i = etapes.findIndex((e) => e.id === id)
    const altra = etapes[i + d]
    if (!altra) return
    try {
      // Si alguna no té ordre (dades antigues), es numeren totes abans d'intercanviar
      if (etapes.some((e) => typeof e.atributs.ordre !== 'number')) {
        const numerades = etapes.map((e, n) => ({ ...e, atributs: { ...e.atributs, ordre: n } }))
        await Promise.all(numerades.map((e) => desaElement(e.id, e)))
        await intercanviaOrdre(numerades[i], numerades[i + d])
      } else {
        await intercanviaOrdre(etapes[i], altra)
      }
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  const posEtapa = etapes.findIndex((e) => e.id === id)

  return (
    <div className="fitxa">
      {visor !== null && <Visor fotos={fitxa.fotos} inici={visor} enTancar={() => setVisor(null)} />}

      <p className="ajuda tipus">{nomTipus(fitxa.tipus)}</p>
      <h1>{fitxa.nom || '(sense nom)'}</h1>
      {fitxa.atributs.com_lanomena && <p className="com-lanomena">«{fitxa.atributs.com_lanomena}»</p>}

      {/* Fotos */}
      <section>
        {fitxa.fotos.length > 0 && (
          <div className="graella">
            {fitxa.fotos.map((f, i) => (
              <button key={f.vincle} className="foto" onClick={() => setVisor(i)} aria-label={`Foto ${i + 1}`}>
                <img src={f.urlMin} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
        <div className="botons-fila fotos-accions">
          <label className="boto">
            + Fotos
            <input type="file" accept="image/*" multiple hidden onChange={puja} disabled={!!pujant} />
          </label>
          <span className="ajuda">
            {pujant
              ? pujant.fet < pujant.total
                ? `Pujant ${pujant.fet + 1} de ${pujant.total}…`
                : `${pujant.errors} no s'han pogut pujar.`
              : nFotos(fitxa.fotos.length)}
          </span>
        </div>
      </section>

      {/* Lloc */}
      {AMB_LLOC.includes(fitxa.tipus) && (
        <section>
          <h2>On</h2>
          {triantLloc ? (
            <TriaElement
              jo={jo}
              tipus="lloc"
              excloure={[id]}
              enTriar={canviaLloc}
              enCancelar={() => setTriantLloc(false)}
            />
          ) : fitxa.on ? (
            <div className="xips">
              <button className="xip" onClick={() => enObrir(fitxa.on.id)}>
                {fitxa.on.nom}
              </button>
              <button className="discret" onClick={() => setTriantLloc(true)}>
                Canvia
              </button>
              <button className="discret" onClick={() => canviaLloc(null)}>
                Treu
              </button>
            </div>
          ) : (
            <button onClick={() => setTriantLloc(true)}>+ Lloc</button>
          )}
        </section>
      )}

      {/* Ordre de l'etapa */}
      {fitxa.tipus === 'etapa' && posEtapa >= 0 && (
        <section>
          <h2>A la vida</h2>
          <div className="botons-fila ordre">
            <button onClick={() => mouEtapa(-1)} disabled={posEtapa === 0}>
              ↑ Abans
            </button>
            <span className="ajuda">
              {posEtapa + 1} de {etapes.length}
              {etapes[posEtapa - 1] && ` · després de ${etapes[posEtapa - 1].nom}`}
            </span>
            <button onClick={() => mouEtapa(1)} disabled={posEtapa === etapes.length - 1}>
              ↓ Després
            </button>
          </div>
        </section>
      )}

      {/* Connectats */}
      <section>
        <h2>Connectats</h2>
        {fitxa.connectats.length === 0 ? (
          <p className="ajuda">Encara cap. S'enllacen en anotar.</p>
        ) : (
          <div className="xips">
            {fitxa.connectats.map((c) => (
              <button key={c.vincle} className="xip" onClick={() => enObrir(c.id)}>
                {c.nom || '(sense nom)'}
                {etiquetaVincle(c) && <small> · {etiquetaVincle(c)}</small>}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Dades */}
      <form className="dades" onSubmit={desa}>
        <h2>Dades</h2>
        <label>
          Nom
          <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
        </label>
        {CAMPS.map(([k, etiqueta, ajuda]) => (
          <label key={k}>
            {etiqueta}
            <input value={form[k] ?? ''} placeholder={ajuda} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </label>
        ))}
        {fitxa.tipus === 'saber' && (
          <label>
            Com es fa
            <textarea
              rows={8}
              value={form.text ?? ''}
              placeholder="La recepta, els passos, la lletra…"
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
          </label>
        )}
        {canviat && (
          <div className="botons-fila desa">
            <button type="submit" className="principal" disabled={desant || !form.nom.trim()}>
              Desa
            </button>
            <button type="button" className="discret" onClick={() => setForm({ nom: fitxa.nom ?? '', text: '', ...pickCamps(fitxa.atributs) })}>
              Desfés
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

/** Els camps de text de la fitxa que hi ha a atributs, com a text. */
function pickCamps(atributs) {
  const camps = {}
  for (const k of ['com_lanomena', 'quan', 'text']) camps[k] = atributs[k] ?? ''
  return camps
}
