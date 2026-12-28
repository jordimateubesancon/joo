// Icona de cada tipus, per als elements sense foto
export const ICONES = {
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',
  animal:
    'M12 20c-3 0-6-1-6-4 0-2.5 3-5 6-5s6 2.5 6 5c0 3-3 4-6 4zM4 11.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM9 7.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM15 7.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4zM20 11.5a1.5 2 0 1 0 0-4 1.5 2 0 0 0 0 4z',
  lloc: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  fet: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  saber: 'M4 10h16v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 3v3M15 3v3',
  etapa: 'M5 22V3M5 4h13l-3 4 3 4H5',
}

/** Un element en rodó: la foto o, si no en té, la icona del tipus. `resta`: "+5". */
export default function Rodona({ element, url, resta }) {
  return (
    <span className="rodona">
      {resta ? (
        <strong>+{resta}</strong>
      ) : (url ?? element.urlMin) ? (
        <img src={url ?? element.urlMin} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={ICONES[element.tipus] ?? ICONES.persona} />
        </svg>
      )}
    </span>
  )
}
