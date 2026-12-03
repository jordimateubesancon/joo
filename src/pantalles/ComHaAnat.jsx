import { useState } from 'react'
import { desaComHaAnat } from '../api'

export default function ComHaAnat({ conversa, enAcabar }) {
  const [text, setText] = useState('')
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)

  async function desa(e) {
    e.preventDefault()
    setDesant(true)
    try {
      await desaComHaAnat(conversa, text.trim())
      enAcabar()
    } catch (err) {
      setError(err)
      setDesant(false)
    }
  }

  return (
    <form className="pagina formulari com-ha-anat" onSubmit={desa}>
      <h1>Com ha anat?</h1>
      <p className="ajuda">Com et surti: què l'ha fet riure, què no li sonava, com ho anomena ella…</p>
      <textarea rows={8} autoFocus value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p className="error">{error.message}</p>}
      <div className="botons-fila">
        <button className="principal" disabled={!text.trim() || desant}>
          Desa
        </button>
        <button type="button" onClick={enAcabar}>
          Més tard
        </button>
      </div>
    </form>
  )
}
