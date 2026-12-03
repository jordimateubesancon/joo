import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { carregaJo } from './api'
import Entrar from './pantalles/Entrar'
import Album from './pantalles/Album'
import Preparacio from './pantalles/Preparacio'
import Conversa from './pantalles/Conversa'
import ComHaAnat from './pantalles/ComHaAnat'

// Navegació mínima per estat (sense router): entrar → preparació / àlbum → conversa → "com ha anat?"
export default function App() {
  const [sessio, setSessio] = useState(undefined)
  const [jo, setJo] = useState(undefined)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState({ nom: 'preparacio' })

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
        <p>Encara no formes part de cap "jo". Demana-ho a qui l'ha creat.</p>
        <button onClick={() => supabase.auth.signOut()}>Surt</button>
      </div>
    )

  if (vista.nom === 'conversa')
    return <Conversa {...vista.dades} enAcabar={(id) => setVista({ nom: 'comHaAnat', conversa: id })} />
  if (vista.nom === 'comHaAnat')
    return <ComHaAnat conversa={vista.conversa} enAcabar={() => setVista({ nom: 'preparacio' })} />

  return (
    <div className="pagina">
      <header className="capcalera">
        <strong>jo · {jo.nom}</strong>
        <nav>
          <button
            className={vista.nom === 'preparacio' ? 'actiu' : ''}
            onClick={() => setVista({ nom: 'preparacio' })}
          >
            Conversa
          </button>
          <button className={vista.nom === 'album' ? 'actiu' : ''} onClick={() => setVista({ nom: 'album' })}>
            Àlbum
          </button>
          <button className="discret" onClick={() => supabase.auth.signOut()}>
            Surt
          </button>
        </nav>
      </header>
      <main>
        {vista.nom === 'album' ? (
          <Album jo={jo} />
        ) : (
          <Preparacio
            jo={jo}
            enComencar={(dades) => setVista({ nom: 'conversa', dades })}
            enCompletar={(id) => setVista({ nom: 'comHaAnat', conversa: id })}
          />
        )}
      </main>
    </div>
  )
}
