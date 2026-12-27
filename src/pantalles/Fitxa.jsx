import { useCallback, useEffect, useState } from 'react'
import {
  afegeixFotos, amagaNota, carregaEtapes, carregaFitxa, carregaNotes, carregaPendents, creaPendent, desaElement,
  intercanviaOrdre, marcaFet, posaLloc,
} from '../api'
import { TIPUS, VINCLE_SENSE_PARAULA, anysFotos, dia, nFotos, nomTipus, qui } from '../text'
import Anota from './Anota'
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
  if (c.tipus === VINCLE_SENSE_PARAULA) return null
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
  const [notes, setNotes] = useState([])
  const [pendents, setPendents] = useState([])
  const [anotant, setAnotant] = useState(false)
  const [nouPendent, setNouPendent] = useState(null) // text o null
  const [error, setError] = useState(null)

  const carrega = useCallback(async () => {
    try {
      const [f, n, p] = await Promise.all([carregaFitxa(id), carregaNotes(id), carregaPendents(jo.id, id)])
      setNotes(n)
      setPendents(p)
      setFitxa(f)
      setForm(formDe(f))
      if (f.tipus === 'etapa') setEtapes(await carregaEtapes(jo.id))
    } catch (err) {
      setError(err)
    }
  }, [id, jo.id])

  useEffect(() => {
    setFitxa(null)
    setVisor(null)
    setTriantLloc(false)
    setAnotant(false)
    carrega()
  }, [carrega])

  if (error) return <p className="error">{error.message}</p>
  if (!fitxa) return <p className="ajuda">…</p>

  const canviat =
    form.nom !== (fitxa.nom ?? '') ||
    form.tipus !== fitxa.tipus ||
    Object.entries(pickCamps(fitxa.atributs)).some(([k, v]) => (form[k] ?? '') !== v)

  async function desa(e) {
    e.preventDefault()
    if (!form.nom.trim()) return
    setDesant(true)
    try {
      const { nom, tipus, ...camps } = form
      const atributs = { ...fitxa.atributs }
      for (const [k, v] of Object.entries(camps)) {
        if (v.trim()) atributs[k] = v.trim()
        else delete atributs[k]
      }
      await desaElement(id, { nom: nom.trim(), tipus, atributs })
      await carrega()
    } catch (err) {
      setError(err)
    }
    setDesant(false)
  }

  /** Es desa al moment, sense tocar el que s'estigui escrivint a Dades. */
  async function canviaGraf(amagat) {
    const atributs = { ...fitxa.atributs }
    if (amagat) atributs.no_graf = true
    else delete atributs.no_graf
    const posa = (a) => {
      setFitxa((f) => ({ ...f, atributs: a }))
      setEtapes((es) => es.map((e) => (e.id === id ? { ...e, atributs: a } : e)))
    }
    posa(atributs) // la casella respon de seguida; si no es pot desar, es desfà
    try {
      await desaElement(id, { nom: fitxa.nom, atributs })
    } catch (err) {
      posa(fitxa.atributs)
      setError(err)
    }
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

  async function fet(p) {
    try {
      await marcaFet(p.id)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  async function desaPendent(e) {
    e.preventDefault()
    if (!nouPendent?.trim()) return
    try {
      await creaPendent(jo.id, { node: id, text: nouPendent.trim() })
      setNouPendent(null)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  async function amagaLaNota(n) {
    if (!confirm('Vols amagar aquesta nota? No s\'esborra, però deixarà de sortir.')) return
    try {
      await amagaNota(n.id)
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
      {/* La recepta (o la lletra, els passos…) es llegeix a dalt: en una conversa es vol ensenyar */}
      {fitxa.tipus === 'saber' && fitxa.atributs.text && <div className="recepta">{fitxa.atributs.text}</div>}

      {anotant ? (
        <Anota
          jo={jo}
          element={fitxa}
          connectats={fitxa.connectats}
          enDesar={() => {
            setAnotant(false)
            carrega()
          }}
          enCancelar={() => setAnotant(false)}
        />
      ) : (
        <button className="principal anota-boto" onClick={() => setAnotant(true)}>
          Anota
        </button>
      )}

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
          <p className="ajuda">Encara cap. S'enllacen amb Anota.</p>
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

      {/* Pendents */}
      <section>
        <h2>Pendents</h2>
        {pendents.length > 0 && (
          <ul className="pendents">
            {pendents.map((p) => (
              <li key={p.id}>
                <span>
                  {p.text}
                  <br />
                  <span className="ajuda">
                    {qui(jo, p.autor)} · {dia(p.creat)}
                  </span>
                </span>
                <button onClick={() => fet(p)}>Fet</button>
              </li>
            ))}
          </ul>
        )}
        {nouPendent === null ? (
          <button className="discret" onClick={() => setNouPendent('')}>
            + Pendent
          </button>
        ) : (
          <form className="botons-fila nou-pendent" onSubmit={desaPendent}>
            <input autoFocus value={nouPendent} placeholder="falta una foto de la Caseta" onChange={(e) => setNouPendent(e.target.value)} />
            <button type="submit" className="principal" disabled={!nouPendent.trim()}>
              Desa
            </button>
            <button type="button" className="discret" onClick={() => setNouPendent(null)}>
              Cancel·la
            </button>
          </form>
        )}
      </section>

      {/* Notes */}
      <section>
        <h2>Notes</h2>
        {notes.length === 0 ? (
          <p className="ajuda">Encara cap.</p>
        ) : (
          <ul className="notes">
            {notes.map((n) => (
              <li key={n.id} className={n.ho_diu_ella ? 'ho-diu-ella' : ''}>
                <p>{n.text}</p>
                <div className="peu-nota">
                  <span className="ajuda">
                    {n.ho_diu_ella && <strong>Ho diu ella · </strong>}
                    {qui(jo, n.autor)} · {dia(n.moment)}
                  </span>
                  {n.altres.map((d) => (
                    <button key={d.id} className="xip petit" onClick={() => enObrir(d.id)}>
                      {d.nom}
                    </button>
                  ))}
                  <button className="discret petit" onClick={() => amagaLaNota(n)}>
                    Amaga
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Dades */}
      <form className="dades" onSubmit={desa}>
        <h2>Dades</h2>
        <label>
          Nom
          <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
        </label>
        {fitxa.tipus !== 'protagonista' && (
          <label>
            Tipus
            <select value={form.tipus} onChange={(e) => setForm({ ...form, tipus: e.target.value })}>
              {TIPUS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.u}
                </option>
              ))}
            </select>
          </label>
        )}
        {CAMPS.map(([k, etiqueta, ajuda]) => (
          <label key={k}>
            {etiqueta}
            <input value={form[k] ?? ''} placeholder={ajuda} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            {/* Les fotos només proposen la data: no s'imposa */}
            {k === 'quan' && !form.quan && anysFotos(fitxa.fotos) && (
              <button type="button" className="discret proposta" onClick={() => setForm({ ...form, quan: anysFotos(fitxa.fotos) })}>
                Les fotos són del {anysFotos(fitxa.fotos)}: posa-ho
              </button>
            )}
          </label>
        ))}
        {form.tipus === 'saber' && (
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
            <button type="button" className="discret" onClick={() => setForm(formDe(fitxa))}>
              Desfés
            </button>
          </div>
        )}
      </form>

      {fitxa.tipus !== 'protagonista' && (
        <section>
          <label className="casella">
            <input type="checkbox" checked={!!fitxa.atributs.no_graf} onChange={(e) => canviaGraf(e.target.checked)} />
            No surt al graf
          </label>
          <p className="ajuda">Es continua trobant amb el cercador i als connectats.</p>
        </section>
      )}
    </div>
  )
}

/** Valors inicials del formulari de dades. */
function formDe(f) {
  return { nom: f.nom ?? '', tipus: f.tipus, ...pickCamps(f.atributs) }
}

/** Els camps de text de la fitxa que hi ha a atributs, com a text. */
function pickCamps(atributs) {
  const camps = {}
  for (const k of ['com_lanomena', 'quan', 'text']) camps[k] = atributs[k] ?? ''
  return camps
}
