import { useCallback, useEffect, useState } from 'react'
import {
  afegeixFotos, amagaNota, carregaEtapes, carregaFitxa, carregaNotes, carregaPendents, creaPendent, desaElement,
  eliminaElement, eliminaFotos, fesPrincipal, fotosCompartides, intercanviaOrdre, marcaFet, posaLloc, treuFotos,
} from '../api'
import { esPersona, rolDe } from '../relacions'
import { TIPUS, anysFotos, dia, nFotos, nomTipus, qui } from '../text'
import Anota from './Anota'
import Connectats from './Connectats'
import TriaElement from './TriaElement'
import Visor from './Visor'

// Camps de text de la fitxa: [clau, etiqueta, ajuda]
const CAMPS = [
  ['com_lanomena', 'Com l\'anomena ella', 'la iaia, el poble…'],
  ['quan', 'Quan', '2013 · estiu del 2013 · quan era petita'],
]
const AMB_LLOC = ['fet', 'persona', 'protagonista']

export default function Fitxa({ jo, id, enObrir, enEliminar }) {
  const [fitxa, setFitxa] = useState(null)
  const [form, setForm] = useState(null) // { nom, com_lanomena, quan, text }
  const [editant, setEditant] = useState(false) // les dades (nom, tipus, quan…)
  const [desant, setDesant] = useState(false)
  const [etapes, setEtapes] = useState([])
  const [visor, setVisor] = useState(null) // índex de la foto oberta
  const [pujant, setPujant] = useState(null) // { fet, total, errors }
  const [triades, setTriades] = useState(null) // ids de les fotos triades, o null si no se'n trien
  const [triantLloc, setTriantLloc] = useState(false)
  const [notes, setNotes] = useState([])
  const [notesObertes, setNotesObertes] = useState(false)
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
    setTriades(null)
    setTriantLloc(false)
    setAnotant(false)
    setEditant(false)
    setNotesObertes(false)
    carrega()
  }, [carrega])

  if (error) return <p className="error">{error.message}</p>
  if (!fitxa) return <p className="ajuda">…</p>

  const canviat =
    form.nom !== (fitxa.nom ?? '') ||
    form.tipus !== fitxa.tipus ||
    form.noGraf !== !!fitxa.atributs.no_graf ||
    Object.entries(pickCamps(fitxa.atributs)).some(([k, v]) => (form[k] ?? '') !== v)

  async function desa(e) {
    e.preventDefault()
    if (!form.nom.trim()) return
    setDesant(true)
    try {
      const { nom, tipus, noGraf, ...camps } = form
      const atributs = { ...fitxa.atributs }
      for (const [k, v] of Object.entries(camps)) {
        if (v.trim()) atributs[k] = v.trim()
        else delete atributs[k]
      }
      if (noGraf) atributs.no_graf = true
      else delete atributs.no_graf
      await desaElement(id, { nom: nom.trim(), tipus, atributs })
      await carrega()
      setEditant(false)
    } catch (err) {
      setError(err)
    }
    setDesant(false)
  }

  async function elimina() {
    const n = fitxa.connectats.filter((c) => !c.deduit).length + (fitxa.on ? 1 : 0)
    const seves = notes.filter((x) => !x.altres.length).length
    const teFills = fitxa.connectats.some((c) => rolDe(c.tipus, c.sentit === 'surt')?.id === 'fill')
    const avis = [
      `Vols eliminar «${fitxa.nom || 'sense nom'}»?`,
      n > 0 && `Té ${n === 1 ? '1 connexió, que es perdrà' : `${n} connexions, que es perdran`}. Els altres elements es queden.`,
      teFills && 'Com que té fills, es poden perdre relacions de germans, avis i néts que joO dedueix.',
      seves > 0 && (seves === 1 ? 'També deixarà de sortir 1 nota.' : `També deixaran de sortir ${seves} notes.`),
      fitxa.fotos.length > 0 && `${nFotos(fitxa.fotos.length)} ${fitxa.fotos.length === 1 ? 'es queda' : 'es queden'} a «Fotos».`,
      'No es pot desfer des de l\'app.',
    ]
    if (!confirm(avis.filter(Boolean).join('\n\n'))) return
    setDesant(true)
    try {
      await eliminaElement(id)
      enEliminar()
    } catch (err) {
      setError(err)
      setDesant(false)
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

  /** Fa una acció amb les fotos triades i torna a carregar la fitxa. */
  async function ambTriades(accio) {
    setDesant(true)
    try {
      await accio()
      setTriades(null)
      await refresca('fotos')
    } catch (err) {
      setError(err)
    }
    setDesant(false)
  }

  /** Torna a carregar només una part ('fotos' o 'connectats'): el que s'estigui escrivint a Dades no es perd. */
  async function refresca(part) {
    const nova = await carregaFitxa(id)
    setFitxa((f) => ({ ...f, [part]: nova[part] }))
  }

  const tria = (foto) => setTriades((t) => (t.includes(foto) ? t.filter((x) => x !== foto) : [...t, foto]))

  /** Les que també surten a un altre element no s'eliminen: només es treuen d'aquí. */
  async function eliminaTriades() {
    try {
      const compartides = await fotosCompartides(id, triades)
      const soles = triades.filter((t) => !compartides.includes(t))
      const n = compartides.length
      const avis = [
        soles.length > 0 && `Vols eliminar ${nFotos(soles.length)}? No es podran recuperar.`,
        n > 0 && `${nFotos(n)} també ${n === 1 ? 'surt' : 'surten'} en un altre element: només es ${n === 1 ? 'traurà' : 'trauran'} d'aquí.`,
      ]
      if (!confirm(avis.filter(Boolean).join('\n\n'))) return
      await ambTriades(async () => {
        await treuFotos(id, triades)
        if (soles.length) await eliminaFotos(soles)
      })
    } catch (err) {
      setError(err)
    }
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
      {editant ? (
        <form className="dades" onSubmit={desa}>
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
          {esPersona(form.tipus) && (
            <label>
              Ell o ella
              <select value={form.genere} onChange={(e) => setForm({ ...form, genere: e.target.value })}>
                <option value="">—</option>
                <option value="ell">Ell</option>
                <option value="ella">Ella</option>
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
          {fitxa.tipus !== 'protagonista' && (
            <label className="casella">
              <input type="checkbox" checked={form.noGraf} onChange={(e) => setForm({ ...form, noGraf: e.target.checked })} />
              <span>
                No surt al graf <span className="ajuda">(es continua trobant amb el cercador)</span>
              </span>
            </label>
          )}
          <div className="botons-fila desa">
            <button type="submit" className="principal" disabled={desant || !canviat || !form.nom.trim()}>
              Desa
            </button>
            <button
              type="button"
              className="discret"
              onClick={() => {
                setForm(formDe(fitxa))
                setEditant(false)
              }}
            >
              Cancel·la
            </button>
            {fitxa.tipus !== 'protagonista' && (
              <button type="button" className="discret treu" onClick={elimina} disabled={desant}>
                Elimina
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <div className="titol-fila">
            <h1>{fitxa.nom || '(sense nom)'}</h1>
            <button className="discret" disabled={anotant} onClick={() => setEditant(true)} aria-label={`Edita les dades de ${fitxa.nom}`}>
              Edita
            </button>
          </div>
          {fitxa.atributs.com_lanomena && <p className="com-lanomena">«{fitxa.atributs.com_lanomena}»</p>}
          {fitxa.atributs.quan && <p className="ajuda quan">{fitxa.atributs.quan}</p>}
          {/* La recepta (o la lletra, els passos…) es llegeix a dalt: en una conversa es vol ensenyar */}
          {fitxa.tipus === 'saber' && fitxa.atributs.text && <div className="recepta">{fitxa.atributs.text}</div>}
        </>
      )}

      {anotant ? (
        <Anota
          jo={jo}
          element={fitxa}
          connectats={fitxa.connectats}
          enDesar={() => {
            setAnotant(false)
            setNotesObertes(true) // que es vegi que la nota hi és
            carrega()
          }}
          enCancelar={() => setAnotant(false)}
        />
      ) : editant ? null : (
        <button className="principal anota-boto" onClick={() => setAnotant(true)}>
          Anota
        </button>
      )}

      {/* Fotos */}
      <section>
        {fitxa.fotos.length > 0 && (
          <div className="graella">
            {fitxa.fotos.map((f, i) => (
              <button
                key={f.vincle}
                className={`foto${triades?.includes(f.id) ? ' triada' : ''}`}
                onClick={() => (triades ? tria(f.id) : setVisor(i))}
                aria-pressed={triades ? triades.includes(f.id) : undefined}
                aria-label={`Foto ${i + 1}${triades && i === 0 ? ', principal' : ''}`}
              >
                <img src={f.urlMin} alt="" loading="lazy" />
                {triades?.includes(f.id) && <span className="num">✓</span>}
                {triades && i === 0 && <span className="etiqueta">Principal</span>}
              </button>
            ))}
          </div>
        )}
        {triades ? (
          <>
            <div className="botons-fila fotos-accions">
              <button
                onClick={() => ambTriades(() => fesPrincipal(fitxa.fotos.find((f) => f.id === triades[0]), fitxa.fotos))}
                disabled={desant || triades.length !== 1 || triades[0] === fitxa.fotos[0]?.id}
              >
                Fes-la principal
              </button>
              <button onClick={() => ambTriades(() => treuFotos(id, triades))} disabled={desant || !triades.length}>
                Treu d'aquí
              </button>
              <button className="perill" onClick={eliminaTriades} disabled={desant || !triades.length}>
                Elimina
              </button>
              <button className="discret" onClick={() => setTriades(null)}>
                Fet
              </button>
            </div>
            <p className="ajuda">
              {triades.length ? `Triades: ${triades.length}.` : 'Toca les fotos per triar-les.'}{' '}
              Les que treus d'aquí es queden a Fotos.
            </p>
          </>
        ) : (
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
            {fitxa.fotos.length > 0 && !pujant && (
              <button className="discret" onClick={() => setTriades([])}>
                Tria fotos
              </button>
            )}
          </div>
        )}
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

      <Connectats
        jo={jo}
        element={fitxa}
        connectats={fitxa.connectats}
        enObrir={enObrir}
        enCanviar={() => refresca('connectats')}
        enGenere={(genere) => {
          setFitxa((f) => ({ ...f, atributs: { ...f.atributs, genere } }))
          setForm((f) => ({ ...f, genere }))
        }}
      />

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
        {notes.length === 0 ? (
          <>
            <h2>Notes</h2>
            <p className="ajuda">Encara cap.</p>
          </>
        ) : (
          <details className="acordio" open={notesObertes} onToggle={(e) => setNotesObertes(e.currentTarget.open)}>
            <summary>
              <h2>Notes ({notes.length})</h2>
            </summary>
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
          </details>
        )}
      </section>
    </div>
  )
}

/** Valors inicials del formulari de dades. */
function formDe(f) {
  return { nom: f.nom ?? '', tipus: f.tipus, noGraf: !!f.atributs.no_graf, ...pickCamps(f.atributs) }
}

/** Els camps de text de la fitxa que hi ha a atributs, com a text. */
function pickCamps(atributs) {
  const camps = {}
  for (const k of ['com_lanomena', 'quan', 'text', 'genere']) camps[k] = atributs[k] ?? ''
  return camps
}
