# Data Model: Treure una foto de la fitxa no l'esborra, l'amaga

Cap taula ni columna nova.

## Entitats

- **Foto**: un `nodes` de tipus `mitja`, amb la seva fila a `fitxers` (`ruta`, `miniatura`).
  `amagat` vol dir que no surt enlloc de l'app.
- **Aparició**: un `vincles` de tipus `mostra`, de la foto (`origen`) a l'element (`desti`).
  `amagat` vol dir que la foto s'ha tret d'aquell element.

**Ha sortit mai**: la foto té algun vincle, amagat o no, encara que l'element estigui amagat.

## Estats d'una foto

| Estat | Com s'hi arriba | Es pot eliminar |
|---|---|---|
| Mai sortida | Pujada des de «Fotos» | Sí |
| En algun element | «Són de…» o pujada des d'una fitxa | No |
| Treta | «Treu d'aquí», o s'elimina l'element | No |
| Amagada | «Amaga», a «Fotos» | No s'ofereix |

Una foto treta pot tornar a un element: es crea una aparició nova i l'amagada es conserva.
De «En algun element» o «Treta» no es torna mai a «Mai sortida».

## `elimina_fotos(ids)`

- **Rebutja la petició sencera** si algun id no és una foto d'un joO de qui la demana, o si alguna
  foto té un vincle, amagat o no.
- **Si l'accepta**: esborra les files de `nodes` i `fitxers` i retorna les rutes dels fitxers.
- **No esborra mai vincles.**
- Només la poden cridar usuaris que han entrat (com ara).

## Permís d'esborrar al bucket `mitjans`

Cal ser membre del joO **i** que la ruta no consti a `fitxers.ruta` ni a `fitxers.miniatura`.
