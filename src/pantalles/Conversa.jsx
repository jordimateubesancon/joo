import { useEffect, useRef, useState } from 'react'
import { anota, tancaConversa } from '../api'

// Pantalla compartida: una foto i dos botons. Res més.
export default function Conversa({ conversa, portes, enAcabar }) {
  const [p, setP] = useState(0)
  const [f, setF] = useState(0)
  const [acabant, setAcabant] = useState(false) // confirmació de "Acabem?"
  const iniciada = useRef(false)
  const wakeLock = useRef(null)

  useEffect(() => {
    if (iniciada.current) return
    iniciada.current = true
    anota(conversa, 'inici')
    anota(conversa, 'porta', portes[0].id)
    // Que la pantalla no s'apagui mentre conversen (si el navegador ho permet)
    navigator.wakeLock?.request('screen').then((w) => (wakeLock.current = w)).catch(() => {})
    return () => wakeLock.current?.release().catch(() => {})
  }, [conversa, portes])

  const porta = portes[p]
  const foto = porta.fotos[f]

  function apunta() {
    const nova = (f + 1) % porta.fotos.length
    setF(nova)
    anota(conversa, 'apunta', porta.id, { foto: porta.fotos[nova].id })
  }

  function altraPorta() {
    const nova = (p + 1) % portes.length
    setP(nova)
    setF(0)
    anota(conversa, 'porta', portes[nova].id)
  }

  async function acaba() {
    anota(conversa, 'final')
    wakeLock.current?.release().catch(() => {})
    await tancaConversa(conversa).catch(console.error)
    enAcabar(conversa)
  }

  return (
    <div className="conversa">
      <img key={foto.url} src={foto.url} alt="" className="foto-gran" />
      <button className="acaba" aria-label="Acabar la conversa" onClick={() => setAcabant(true)}>
        ×
      </button>
      {acabant ? (
        <div className="botons-conversa">
          <button onClick={acaba}>Sí, acabem</button>
          <button onClick={() => setAcabant(false)}>Continuem</button>
        </div>
      ) : (
        // Els botons no es mouen mai de lloc; si no tenen res a fer, queden apagats
        <div className="botons-conversa">
          <button onClick={apunta} disabled={porta.fotos.length < 2}>
            apunta
          </button>
          <button onClick={altraPorta} disabled={portes.length < 2}>
            una altra porta
          </button>
        </div>
      )}
    </div>
  )
}
