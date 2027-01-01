import { useEffect, useRef, useState } from 'react'
import { agrupa, posicioDe } from '../mapa'
import { nomGraf } from '../text'
import { AVIS_MAPA, VISTA_GENERAL, useMapa } from './llencMapa'
import Rodona, { ICONES } from './Rodona'

const TAPEN = 92 // píxels: més a prop, dues fotos amb el nom es taparien
const ESCALA_POBLE = 13 // en encabir els llocs, no s'acosta més

/**
 * Els llocs al mapa, cadascun amb la foto i el nom. Els que es tapen surten junts i, en tocar-los,
 * es tria. `zona` ({ centre, zoom, clau }) viu a App, per trobar el mapa com s'havia deixat.
 */
export default function Mapa({ llocs, zona, setZona, enObrir }) {
  const { ref, llenc, falla } = useMapa()
  const [triant, setTriant] = useState(null) // els llocs d'un grup
  // Canvia quan canvien els llocs que surten o on són: llavors el mapa s'hi ajusta
  const clau = llocs.map((e) => `${e.id}:${posicioDe(e).lat},${posicioDe(e).lon}`).join(' ')
  const clauVista = useRef(null)
  const obre = useRef(enObrir)
  obre.current = enObrir

  useEffect(() => {
    if (!llenc) return
    const { mapa } = llenc
    if (zona) mapa.setView(zona.centre, zona.zoom)
    else mapa.setView(VISTA_GENERAL.centre, VISTA_GENERAL.zoom)
    clauVista.current = zona?.clau ?? null
    mapa.on('movestart', () => setTriant(null))
    mapa.on('moveend', () => {
      const { lat, lng } = mapa.getCenter()
      setZona({ centre: [lat, lng], zoom: mapa.getZoom(), clau: clauVista.current })
    })
  }, [llenc])

  useEffect(() => {
    setTriant(null)
    if (!llenc) return
    const { L, mapa } = llenc
    // Si no en queda cap, el mapa no es mou
    if (llocs.length && clauVista.current !== clau) {
      clauVista.current = clau
      const limits = llocs.map((e) => [posicioDe(e).lat, posicioDe(e).lon])
      mapa.fitBounds(limits, { padding: [60, 60], maxZoom: ESCALA_POBLE, animate: false })
    }

    const capa = L.layerGroup().addTo(mapa)
    function dibuixa() {
      capa.clearLayers()
      const punts = llocs.map((element) => {
        const { lat, lon } = posicioDe(element)
        const { x, y } = mapa.project([lat, lon])
        return { element, lat, lon, x, y }
      })
      for (const grup of agrupa(punts, TAPEN)) {
        const membres = grup.map((p) => p.element)
        const icon = L.divIcon({ html: etiqueta(membres), className: 'al-mapa', iconSize: [90, 90], iconAnchor: [45, 32] })
        L.marker([grup[0].lat, grup[0].lon], { icon })
          .on('click', () => (membres.length > 1 ? setTriant(membres) : obre.current(membres[0].id)))
          .addTo(capa)
      }
    }
    dibuixa()
    mapa.on('zoomend', dibuixa)
    return () => {
      mapa.off('zoomend', dibuixa)
      capa.remove()
    }
  }, [llenc, llocs])

  return (
    <>
      <div className="mapa-marc">
        <div className="mapa" ref={ref} />
        {triant && (
          <div className="mapa-tria" role="group" aria-label="Quin lloc">
            {triant.map((e) => (
              <button key={e.id} onClick={() => enObrir(e.id)}>
                <Rodona element={e} />
                {nomGraf(e)}
              </button>
            ))}
          </div>
        )}
      </div>
      {falla && <p className="ajuda" role="status">{AVIS_MAPA}</p>}
    </>
  )
}

/** La foto (o la icona) i el nom, per a Leaflet. Els noms, sempre com a text: mai com a HTML. */
function etiqueta(membres) {
  const [primer] = membres
  const node = document.createElement('div')
  const rodona = node.appendChild(document.createElement('span'))
  rodona.className = 'rodona'
  if (primer.urlMin) {
    const img = rodona.appendChild(document.createElement('img'))
    img.src = primer.urlMin
    img.alt = ''
    img.draggable = false
  } else {
    const svg = rodona.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')).setAttribute('d', ICONES.lloc)
  }
  const nom = node.appendChild(document.createElement('span'))
  nom.className = 'nom'
  nom.textContent = nomGraf(primer)
  if (membres.length > 1) {
    const mes = node.appendChild(document.createElement('strong'))
    mes.className = 'quants'
    mes.textContent = membres.length
  }
  return node
}
