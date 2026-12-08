import { useEffect, useRef, useState } from 'react'

/**
 * Fotos a pantalla completa. Lliscar (o fletxes del teclat) per passar; × per tancar.
 * Pantalla compartida: res més que la foto.
 */
export default function Visor({ fotos, inici = 0, enTancar }) {
  const [i, setI] = useState(inici)
  const x0 = useRef(null)
  const n = fotos.length

  const passa = (d) => setI((a) => (a + d + n) % n)

  useEffect(() => {
    function tecla(e) {
      if (e.key === 'ArrowRight') passa(1)
      else if (e.key === 'ArrowLeft') passa(-1)
      else if (e.key === 'Escape') enTancar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  function final(e) {
    if (x0.current === null) return
    const dx = e.clientX - x0.current
    x0.current = null
    if (Math.abs(dx) > 40) passa(dx < 0 ? 1 : -1)
  }

  const foto = fotos[i]
  return (
    <div
      className="visor"
      onPointerDown={(e) => (x0.current = e.clientX)}
      onPointerUp={final}
      onPointerCancel={() => (x0.current = null)}
    >
      <img key={foto.id} className="foto-gran" src={foto.url} alt="" draggable="false" />
      {n > 1 && (
        <span className="comptador">
          {i + 1} / {n}
        </span>
      )}
      <button className="acaba" aria-label="Tanca" onClick={enTancar} onPointerDown={(e) => e.stopPropagation()}>
        ×
      </button>
    </div>
  )
}
