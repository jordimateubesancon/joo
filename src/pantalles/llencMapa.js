// El mapa buit, per a les dues pantalles que en tenen: mirar els llocs i posar-ne la posició.
import { useEffect, useRef, useState } from 'react'

// Condicions d'ús: https://operations.osmfoundation.org/policies/tiles/
const IMATGES = import.meta.env.VITE_MAPA_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ORIGEN =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'

export const AVIS_MAPA = 'Ara mateix el mapa no es pot veure.'

/** Quan encara no hi ha res per ensenyar: Europa. */
export const VISTA_GENERAL = { centre: [48, 9], zoom: 4 }

/**
 * Leaflet es baixa només quan s'obre un mapa. Retorna { ref, llenc, falla }: `ref`, per al div;
 * `llenc`, { L, mapa } quan ja hi és (encara sense cap vista: la posa qui el fa servir).
 */
export function useMapa() {
  const ref = useRef(null)
  const [llenc, setLlenc] = useState(null)
  const [falla, setFalla] = useState(false)

  useEffect(() => {
    let viu = true
    let mapa
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([{ default: L }]) => {
        if (!viu) return
        mapa = L.map(ref.current, { zoomControl: false })
        mapa.attributionControl.setPrefix(false)
        L.control.zoom({ zoomInTitle: 'Acosta', zoomOutTitle: 'Allunya' }).addTo(mapa)
        L.tileLayer(IMATGES, { attribution: ORIGEN, maxZoom: 19 })
          .on('tileerror', () => setFalla(true))
          .on('tileload', () => setFalla(false))
          .addTo(mapa)
        setLlenc({ L, mapa })
      })
      .catch((err) => {
        console.error(err)
        if (viu) setFalla(true)
      })
    return () => {
      viu = false
      mapa?.remove()
    }
  }, [])

  return { ref, llenc, falla }
}
