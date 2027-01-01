// El que comparteixen les dues pantalles amb la protagonista al centre: l'Inici i el graf.
import { useEffect, useLayoutEffect, useState } from 'react'
import { urls } from '../api'
import Rodona from './Rodona'

/** L'amplada del llenç, també quan canvia. `llest`: el llenç ja és a la pantalla. */
export function useAmplada(ref, llest) {
  const [ample, setAmple] = useState(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    const mesura = () => setAmple(ref.current.clientWidth)
    mesura()
    const ro = new ResizeObserver(mesura)
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [llest])
  return ample
}

/** L'adreça de la foto gran del centre, quan ja s'ha baixat: la miniatura no es veuria prou bé. */
export function useFotoGran(centre) {
  const [fotoGran, setFotoGran] = useState(null) // { id, url }
  useEffect(() => {
    if (!centre?.foto) return
    let viu = true
    urls([centre.foto])
      .then(([url]) => {
        if (!url) return
        // Es canvia quan ja s'ha baixat, perquè no quedi en blanc
        const img = new Image()
        img.onload = () => viu && setFotoGran({ id: centre.id, url })
        img.src = url
      })
      .catch(console.error) // queda la miniatura
    return () => {
      viu = false
    }
  }, [centre?.id, centre?.foto])
  return fotoGran?.id === centre?.id ? fotoGran?.url : undefined
}

/** Un grup es veu amb les cares dels seus: abans les fotos que un número. */
export function Mosaic({ membres }) {
  const amb = membres.filter((m) => m.urlMin).slice(0, 4)
  if (!amb.length) return <Rodona element={membres[0]} />
  return (
    <span className={`rodona mosaic de${amb.length}`}>
      {amb.map((m) => (
        <img key={m.id} src={m.urlMin} alt="" draggable={false} />
      ))}
    </span>
  )
}

/** On va un node del llenç. */
export const estilNode = (n) => ({
  '--mida': `${n.mida}px`,
  width: n.caixa,
  transform: `translate(${n.x - n.caixa / 2}px, ${n.y - n.mida / 2}px)`,
})
