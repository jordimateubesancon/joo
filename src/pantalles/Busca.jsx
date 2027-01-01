import CampCerca from './CampCerca'

/**
 * El cercador de les pantalles que es miren amb ella. `cerca`: el resultat de `relacionats`. Si res
 * no es diu així, es pot crear.
 */
export default function Busca({ text, setText, cerca, enCrear }) {
  return (
    <div className="cercador">
      <CampCerca text={text} setText={setText} />
      {cerca?.coincidents.length === 0 && (
        <p className="ajuda">
          Aquí no hi ha res amb «{text.trim()}».{' '}
          <button className="discret" onClick={() => enCrear(text)}>
            Crea'l
          </button>
        </p>
      )}
    </div>
  )
}
