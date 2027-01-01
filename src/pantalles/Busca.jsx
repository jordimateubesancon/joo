/**
 * El cercador de les pantalles que es miren amb ella. `cerca`: el resultat de `relacionats`. Si res
 * no es diu així, es pot crear.
 */
export default function Busca({ text, setText, cerca, enCrear }) {
  return (
    <div className="cercador">
      <input
        type="search"
        placeholder="Busca…"
        aria-label="Busca"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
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
