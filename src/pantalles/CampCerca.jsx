/** El camp de cerca, amb una «x» per esborrar-ne el text (la del navegador no surt a tot arreu). */
export default function CampCerca({ text, setText }) {
  return (
    <div className="camp-cerca">
      <input
        type="search"
        placeholder="Busca…"
        aria-label="Busca"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
      {text && (
        <button
          type="button"
          className="discret"
          aria-label="Esborra la cerca"
          onMouseDown={(e) => e.preventDefault()} // el teclat es queda com estava: obert o tancat
          onClick={() => setText('')}
        >
          ✕
        </button>
      )}
    </div>
  )
}
