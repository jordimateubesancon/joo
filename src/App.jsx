import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { carregaJo } from './api'
import { vigilaTancament } from './fotos'
import Entrar from './pantalles/Entrar'
import Inici from './pantalles/Inici'
import Fitxa from './pantalles/Fitxa'
import Fotos from './pantalles/Fotos'
import Graf from './pantalles/Graf'
import Llista from './pantalles/Llista'
import Pendents from './pantalles/Pendents'
import Tipus from './pantalles/Tipus'
import Vista from './pantalles/Vista'
import { TIPUS } from './text'

// Pantalles on es torna des d'un element, amb el nom que surt al botó (el del tipus, si és un tipus)
const ORIGENS = { pendents: 'Pendents', fotos: 'Fotos', graf: 'Graf', llista: 'Tot', tipus: null }

// Com es miren els llocs en entrar-hi des de l'Inici
const LLOCS_EN_FOTOS = { mode: 'fotos', zona: null }

// Navegació mínima per estat (sense router): inici → element → element connectat → …
// `edita`: l'element s'està editant (Fitxa) i no només mirant (Vista)
export default function App() {
  const [sessio, setSessio] = useState(undefined)
  const [jo, setJo] = useState(undefined)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState({ nom: 'inici' })
  // La cerca es conserva en anar i tornar d'una fitxa
  const [cerca, setCerca] = useState({ text: '', filtre: 'tot' })
  // El que es busca a l'Inici, al graf i a un tipus: el mateix text, per passar de l'un a l'altre
  const [text, setText] = useState('')
  // El camí del graf, també
  const [cami, setCami] = useState([])
  // El tipus que s'està mirant, també
  const [tipus, setTipus] = useState(null)
  // Si els llocs es miren en fotos o al mapa, i quina zona, també
  const [mapa, setMapa] = useState(LLOCS_EN_FOTOS)
  // Fotos que s'estan eliminant o no s'han acabat d'eliminar: aquí, perquè canviar de pantalla no ho perdi
  const [eliminacio, setEliminacio] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessio(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessio(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => vigilaTancament(window, eliminacio), [eliminacio])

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
  // `origen`: la pantalla on es torna quan s'acaben les fitxes (inici o una d'ORIGENS)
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
        ? { ...v, edita: false, id: cami.at(-1), enrere: cami.slice(0, -1) }
        : { nom: v.origen in ORIGENS ? v.origen : 'inici' }
    })
  const edita = (si) => setVista((v) => ({ ...v, edita: si }))
  const enrere = () =>
    setVista((v) =>
      v.enrere?.length
        ? { ...v, id: v.enrere.at(-1), enrere: v.enrere.slice(0, -1) }
        : { nom: v.origen in ORIGENS ? v.origen : 'inici' },
    )

  /** La llista de tots els elements. */
  const tot = () => {
    setCerca({ text: '', filtre: 'tot' })
    setVista({ nom: 'llista' })
  }
  /** Crear un element, amb el nom que es buscava si no hi era. */
  const crea = (nom, filtre = 'tot') => {
    setText('')
    setCerca({ text: nom, filtre })
    setVista({ nom: 'llista', comencaNou: true })
  }
  const nomDelTipus = TIPUS.find((t) => t.id === tipus)?.pl

  const mirant = vista.nom === 'fitxa' && !vista.edita

  return (
    <div className="pagina">
      {/* Mirant un element, res més que l'element: és la pantalla que es comparteix amb ella */}
      {!mirant && <header className="capcalera">
        <button className="discret marca" onClick={inici}>
          <strong>joO · {jo.nom}</strong>
        </button>
        <nav>
          <button className="discret" onClick={() => supabase.auth.signOut()}>
            Surt
          </button>
        </nav>
      </header>}
      <main>
        {vista.nom === 'fotos' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Fotos jo={jo} enObrir={obre} eliminacio={eliminacio} setEliminacio={setEliminacio} />
          </>
        ) : vista.nom === 'graf' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Graf jo={jo} cami={cami} setCami={setCami} text={text} setText={setText} enObrir={obre} enCrear={crea} />
          </>
        ) : vista.nom === 'llista' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Llista
              jo={jo}
              cerca={cerca}
              setCerca={setCerca}
              comencaNou={vista.comencaNou}
              enObrir={obre}
              enCrear={(id) => setVista({ nom: 'fitxa', id, edita: true, enrere: [], origen: 'llista' })}
            />
          </>
        ) : vista.nom === 'tipus' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Tipus
              jo={jo}
              tipus={tipus}
              text={text}
              setText={setText}
              mapa={mapa}
              setMapa={setMapa}
              enObrir={obre}
              enNou={(nom) => crea(nom, tipus)}
            />
          </>
        ) : vista.nom === 'pendents' ? (
          <>
            <button className="discret" onClick={inici}>
              ← Inici
            </button>
            <Pendents jo={jo} enObrir={obre} />
          </>
        ) : vista.nom === 'fitxa' && vista.edita ? (
          <Fitxa
            key={vista.id}
            jo={jo}
            id={vista.id}
            enObrir={obre}
            enTancar={() => edita(false)}
            enEliminar={() => eliminat(vista.id)}
          />
        ) : vista.nom === 'fitxa' ? (
          <>
            <div className="botons-fila navega">
              <button className="discret" onClick={enrere}>
                ← {vista.enrere.length ? 'Enrere' : vista.origen === 'tipus' ? nomDelTipus : (ORIGENS[vista.origen] ?? 'Inici')}
              </button>
              {(vista.enrere.length > 0 || vista.origen !== 'inici') && (
                <button className="discret" onClick={inici}>
                  Inici
                </button>
              )}
              <button className="discret edita" onClick={() => edita(true)}>
                Edita
              </button>
            </div>
            <Vista key={vista.id} jo={jo} id={vista.id} enObrir={obre} />
          </>
        ) : (
          <Inici
            jo={jo}
            text={text}
            setText={setText}
            enTipus={(t) => {
              if (t === 'persona') {
                setCami([]) // des de l'Inici, sempre comença per la protagonista
                setVista({ nom: 'graf' })
              } else {
                setMapa(LLOCS_EN_FOTOS)
                setTipus(t)
                setVista({ nom: 'tipus' })
              }
            }}
            enObrir={obre}
            enNou={crea}
            enTot={tot}
            enFotos={() => setVista({ nom: 'fotos' })}
            enPendents={() => setVista({ nom: 'pendents' })}
          />
        )}
      </main>
    </div>
  )
}
