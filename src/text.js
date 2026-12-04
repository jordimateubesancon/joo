// Textos petits compartits entre pantalles.

/** "1 foto", "3 fotos", "sense fotos". */
export function nFotos(n) {
  if (!n) return 'sense fotos'
  return n === 1 ? '1 foto' : `${n} fotos`
}
