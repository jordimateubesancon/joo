import { useCallback, useEffect, useState } from 'react'
import { TIPUS_PORTA, amaga, carregaFotos, carregaPortes, desaPorta, pujaFoto } from '../api'
import { nFotos } from '../text'

const MAX_FOTOS_PORTA = 10

export default function Album({ jo }) {
  const [fotos, setFotos] = useState([])
  const [portes, setPortes] = useState([])
  const [editant, setEditant] = useState(null) // { id?, nom, tipus, nota, atributs, fotoIds }
  const [pujant, setPujant] = useState(null) // { fet, total, errors }
  const [error, setError] = useState(null)

  const carrega = useCallback(async () => {
    try {
      const [f, p] = await Promise.all([carregaFotos(jo.id), carregaPortes(jo.id)])
      const visibles = new Set(f.map((x) => x.id))
      setFotos(f)
      // Només compten les fotos visibles (una foto amagada no surt a la conversa)
      setPortes(p.map((porta) => ({ ...porta, fotoIds: porta.fotoIds.filter((id) => visibles.has(id)) })))
    } catch (e) {
      setError(e)
    }
  }, [jo.id])

  useEffect(() => {
    carrega()
  }, [carrega])

  async function puja(e) {
    const llista = [...e.target.files]
    e.target.value = ''
    let errors = 0
    setPujant({ fet: 0, total: llista.length, errors })
    for (let i = 0; i < llista.length; i++) {
      try {
        await pujaFoto(jo.id, llista[i])
      } catch (err) {
        console.error(err)
        errors++
      }
      setPujant({ fet: i + 1, total: llista.length, errors })
    }
    await carrega()
    setPujant(errors ? { fet: llista.length, total: llista.length, errors } : null)
  }

  function triaFoto(id) {
    setEditant((ed) => {
      const ja = ed.fotoIds.includes(id)
      if (!ja && ed.fotoIds.length >= MAX_FOTOS_PORTA) return ed
      return { ...ed, fotoIds: ja ? ed.fotoIds.filter((f) => f !== id) : [...ed.fotoIds, id] }
    })
  }

  async function amagaFoto(id) {
    if (!confirm('Vols amagar aquesta foto? No s\'esborra, però deixarà de sortir.')) return
    await amaga(id).catch(setError)
    carrega()
  }

  async function amagaPorta(p) {
    if (!confirm(`Vols amagar la porta "${p.nom}"? No s'esborra.`)) return
    await amaga(p.id).catch(setError)
    carrega()
  }

  async function desa(e) {
    e.preventDefault()
    try {
      await desaPorta(jo.id, editant, editant.fotoIds)
      setEditant(null)
      carrega()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="album">
      {error && <p className="error">{error.message}</p>}

      {editant ? (
        <form className="editor-porta" onSubmit={desa}>
          <h2>{editant.id ? 'Edita la porta' : 'Nova porta'}</h2>
          <label>
            Nom
            <input required value={editant.nom} placeholder="Cadaqués" onChange={(e) => setEditant({ ...editant, nom: e.target.value })} />
          </label>
          <label>
            Tipus
            <select value={editant.tipus} onChange={(e) => setEditant({ ...editant, tipus: e.target.value })}>
              {TIPUS_PORTA.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Què evitar (opcional, només ho veu l'acompanyant)
            <textarea rows={2} value={editant.nota} onChange={(e) => setEditant({ ...editant, nota: e.target.value })} />
          </label>
          <p className="ajuda">
            Toca les fotos de sota en l'ordre que vulguis ({editant.fotoIds.length}/{MAX_FOTOS_PORTA}).
          </p>
          <div className="botons-fila">
            <button className="principal" disabled={!editant.nom.trim() || !editant.fotoIds.length}>
              Desa
            </button>
            <button type="button" onClick={() => setEditant(null)}>
              Cancel·la
            </button>
          </div>
        </form>
      ) : (
        <section>
          <div className="titol-fila">
            <h2>Portes</h2>
            <button onClick={() => setEditant({ nom: '', tipus: 'lloc', nota: '', fotoIds: [] })}>+ Nova porta</button>
          </div>
          {!portes.length && <p className="ajuda">Encara no hi ha cap porta. Puja fotos i crea'n una.</p>}
          <ul className="llista-portes">
            {portes.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nom}</strong> <span className="ajuda">· {p.tipus} · {nFotos(p.fotoIds.length)}</span>
                  {p.atributs.nota && <p className="nota">⚠ {p.atributs.nota}</p>}
                </div>
                <div className="botons-fila">
                  <button onClick={() => setEditant({ ...p, nota: p.atributs.nota ?? '', fotoIds: [...p.fotoIds] })}>
                    Edita
                  </button>
                  <button className="discret" onClick={() => amagaPorta(p)}>
                    Amaga
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="titol-fila">
          <h2>Fotos</h2>
          {!editant && (
            <label className="boto">
              Puja fotos
              <input type="file" accept="image/*" multiple hidden onChange={puja} disabled={!!pujant} />
            </label>
          )}
        </div>
        {pujant && (
          <p className="ajuda">
            {pujant.fet < pujant.total ? `Pujant ${pujant.fet}/${pujant.total}…` : 'Pujada acabada.'}
            {pujant.errors > 0 && ` ${pujant.errors} no s'han pogut pujar.`}
          </p>
        )}
        <div className="graella">
          {fotos.map((f) => {
            if (!editant)
              // Fora de l'editor, tocar la foto no fa res: s'amaga només amb el botó explícit
              return (
                <div key={f.id} className="foto">
                  <img src={f.urlMin} alt="" loading="lazy" />
                  <button className="amaga-foto" onClick={() => amagaFoto(f.id)}>
                    Amaga
                  </button>
                </div>
              )
            const ordre = editant.fotoIds.indexOf(f.id)
            return (
              <button key={f.id} className={`foto ${ordre >= 0 ? 'triada' : ''}`} onClick={() => triaFoto(f.id)}>
                <img src={f.urlMin} alt="" loading="lazy" />
                {ordre >= 0 && <span className="num">{ordre + 1}</span>}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
