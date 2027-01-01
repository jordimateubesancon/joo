/**
 * El que s'està eliminant o no s'ha acabat d'eliminar: { fotos, enCurs } o null.
 * Si es tanca joO abans d'hora, la imatge es quedaria desada sense que ningú la veiés.
 */
export default function AvisEliminacio({ eliminacio, enTornar }) {
  if (!eliminacio) return null
  if (eliminacio.enCurs) return <p className="avis" role="status">Eliminant… No tanquis joO fins que acabi.</p>
  return (
    <div className="avis" role="alert">
      <p>{eliminacio.fotos.length === 1 ? 'La foto encara no s\'ha eliminat del tot.' : 'Les fotos encara no s\'han eliminat del tot.'} No tanquis joO.</p>
      <button onClick={enTornar}>Torna-ho a provar</button>
    </div>
  )
}
