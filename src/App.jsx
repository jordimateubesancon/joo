import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { carregaJo } from './api'
import Entrar from './pantalles/Entrar'
import Inici from './pantalles/Inici'
import Fitxa from './pantalles/Fitxa'
import Fotos from './pantalles/Fotos'
import Graf from './pantalles/Graf'
import Pendents from './pantalles/Pendents'

// Navegació mínima per estat (sense router): inici → fitxa → fitxa connectada → …
export default function App() {
  const [sessio, setSessio] = useState(undefined)
  const [jo, setJo] = useState(undefined)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState({ nom: 'inici' })
  // La cerca es conserva en anar i tornar d'una fitxa
  const [cerca, setCerca] = useState({ text: '', filtre: 'tot' })
  // El camí del graf, també
  const [cami, setCami] = useState([])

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
  // D'una fitxa a una altra (connectats): es guarda d'on venim per poder tornar
  // `origen`: la pantalla on es torna quan s'acaben les fitxes (inici, graf, fotos o pendents)
  const obre = (id) =>
    setVista((v) =>
      v.nom === 'fitxa'
        ? { nom: 'fitxa', id, enrere: [...v.enrere, v.id], origen: v.origen }
        : { nom: 'fitxa', id, enrere: [], origen: v.nom },
    )
  /** Un cop eliminat un element, es torna a la pantalla d'abans, sense passar mai més per ell. */
  const eliminat = (id) =>
    setVista((v) => {
      const cami = (v.enrere ?? []).filter((x) => x !== id)
      return cami.length
        ? { ...v, id: cami.at(-1), enrere: cami.slice(0, -1) }
        : { nom: ['pendents', 'fotos', 'graf'].includes(v.origen) ? v.origen : 'inici' }
    })
  const enrere = () =>
    setVista((v) =>
      v.enrere?.length
        ? { ...v, id: v.enrere.at(-1), enrere: v.enrere.slice(0, -1) }
        : { nom: ['pendents', 'fotos', 'graf'].includes(v.origen) ? v.origen : 'inici' },
    )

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
            <Fotos jo={jo} enObrir={obre} />
          </>
        ) : vista.nom === 'graf' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Graf jo={jo} cami={cami} setCami={setCami} enObrir={obre} />
          </>
        ) : vista.nom === 'pendents' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Pendents jo={jo} enObrir={obre} />
          </>
        ) : vista.nom === 'fitxa' ? (
          <>
            <div className="botons-fila navega">
              <button className="discret" onClick={enrere}>
                ← {vista.enrere.length ? 'Enrere' : { pendents: 'Pendents', fotos: 'Fotos', graf: 'Graf' }[vista.origen] ?? 'Inici'}
              </button>
              {(vista.enrere.length > 0 || vista.origen !== 'inici') && (
                <button className="discret" onClick={inici}>
                  Inici
                </button>
              )}
            </div>
            <Fitxa key={vista.id} jo={jo} id={vista.id} enObrir={obre} enEliminar={() => eliminat(vista.id)} />
          </>
        ) : (
          <Inici
            jo={jo}
            cerca={cerca}
            setCerca={setCerca}
            enObrir={obre}
            enGraf={() => {
              setCami([]) // des de l'Inici, sempre comença per la protagonista
              setVista({ nom: 'graf' })
            }}
            enFotos={() => setVista({ nom: 'fotos' })}
            enPendents={() => setVista({ nom: 'pendents' })}
          />
        )}
      </main>
    </div>
  )
}
