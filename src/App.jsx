import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { carregaJo } from './api'
import Entrar from './pantalles/Entrar'
import Inici from './pantalles/Inici'
import Album from './pantalles/Album'

// Navegació mínima per estat (sense router): inici → fitxa → …
export default function App() {
  const [sessio, setSessio] = useState(undefined)
  const [jo, setJo] = useState(undefined)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState({ nom: 'inici' })
  // La cerca es conserva en anar i tornar d'una fitxa
  const [cerca, setCerca] = useState({ text: '', filtre: 'tot' })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessio(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessio(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sessio) carregaJo().then(setJo).catch(setError)
  }, [sessio])

  if (sessio === undefined) return <p className="centrat">…</p>
  if (!sessio) return <Entrar />
  if (error) return <p className="centrat error">{error.message}</p>
  if (jo === undefined) return <p className="centrat">…</p>
  if (jo === null)
    return (
      <div className="centrat">
        <p>Encara no formes part de cap joO. Demana-ho a qui l'ha creat.</p>
        <button onClick={() => supabase.auth.signOut()}>Surt</button>
      </div>
    )

  const inici = () => setVista({ nom: 'inici' })

  return (
    <div className="pagina">
      <header className="capcalera">
        <button className="discret marca" onClick={inici}>
          <strong>joO · {jo.nom}</strong>
        </button>
        <nav>
          <button className="discret" onClick={() => supabase.auth.signOut()}>
            Surt
          </button>
        </nav>
      </header>
      <main>
        {vista.nom === 'fotos' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Album jo={jo} />
          </>
        ) : vista.nom === 'fitxa' ? (
          // Pas 3b: la fitxa de l'element
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <p className="ajuda">Fitxa de l'element (en construcció).</p>
          </>
        ) : (
          <Inici
            jo={jo}
            cerca={cerca}
            setCerca={setCerca}
            enObrir={(id) => setVista({ nom: 'fitxa', id })}
            enFotos={() => setVista({ nom: 'fotos' })}
          />
        )}
      </main>
    </div>
  )
}
