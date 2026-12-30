const NOMS = [
  ['sense', 'Per dir de què són'],
  ['totes', 'Totes'],
  ['amagades', 'Amagades'],
]

/** Els filtres de Fotos, sempre els mateixos i al mateix lloc, amb quantes fotos hi ha a cadascun. */
export default function FiltresFotos({ grups, filtre, enTriar }) {
  return (
    <div className="filtres" role="group" aria-label="Quines fotos">
      {NOMS.map(([clau, nom]) => (
        <button key={clau} className={filtre === clau ? 'actiu' : ''} aria-pressed={filtre === clau} onClick={() => enTriar(clau)}>
          {`${nom} (${grups[clau].length})`}
        </button>
      ))}
    </div>
  )
}
