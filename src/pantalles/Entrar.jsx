import { useState } from 'react'
import { supabase } from '../supabase'

// Prototip 1: correu + contrasenya donats d'alta a mà (vegeu README).
// L'enllaç màgic necessita un servidor de correu propi (SMTP): arriba amb les invitacions.
export default function Entrar() {
  const [correu, setCorreu] = useState('')
  const [contrasenya, setContrasenya] = useState('')
  const [estat, setEstat] = useState(null)

  async function entra(e) {
    e.preventDefault()
    setEstat('entrant')
    const { error } = await supabase.auth.signInWithPassword({ email: correu.trim(), password: contrasenya })
    setEstat(error ? 'error' : null)
  }

  return (
    <form className="centrat formulari" onSubmit={entra}>
      <h1>jo</h1>
      <label>
        Correu
        <input type="email" autoComplete="email" required value={correu} onChange={(e) => setCorreu(e.target.value)} />
      </label>
      <label>
        Contrasenya
        <input
          type="password"
          autoComplete="current-password"
          required
          value={contrasenya}
          onChange={(e) => setContrasenya(e.target.value)}
        />
      </label>
      <button className="principal" disabled={estat === 'entrant'}>
        Entra
      </button>
      {estat === 'error' && <p className="error">No s'ha pogut entrar. Revisa el correu i la contrasenya.</p>}
    </form>
  )
}
