# Data Model: Eliminar per sempre una foto amagada

Cap taula ni columna nova.

| Estat de la foto | Es pot eliminar |
|---|---|
| Visible, mai sortida en un element | Sí |
| Visible, en un element o treta d'un | No: primer s'amaga |
| Amagada | Sí |

## `elimina_fotos(ids)`

- Ignora els identificadors que ja no existeixen.
- Rebutja la petició sencera si algun no és una foto d'un joO de qui la demana, o si alguna foto és
  visible i té un vincle, amagat o no.
- Si l'accepta, esborra els vincles de la foto, el `nodes` i la fila de `fitxers`, i retorna les
  rutes. No toca cap altre node.
- Si una nota o un pendent apuntés a la foto, la clau forana ho atura tot.

El permís d'esborrar del bucket no canvia (0006): només fitxers que ja no consten a `fitxers`.
