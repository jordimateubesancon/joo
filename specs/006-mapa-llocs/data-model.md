# Data Model: Mapa dels llocs

Cap taula ni columna nova. Cap migració.

## Lloc (`nodes`, tipus `lloc`)

| Camp | Valor |
|---|---|
| `atributs.posicio` | `{ "lat": número, "lon": número }`, o no hi és |

- Vàlida: `lat` entre -90 i 90, `lon` entre -180 i 180, tots dos números. Una de no vàlida compta com si
  no hi fos, i no es desa mai.
- Treure-la elimina la clau `posicio`; els altres atributs no canvien.
- Si l'element passa a ser d'un altre tipus, la clau es conserva però no es fa servir.

| Estat | Com s'hi arriba | On surt |
|---|---|---|
| Sense posició | Per defecte, o en treure-la | «Altres llocs» |
| Amb posició | En confirmar un punt | Mapa |

Amb «No surt al graf», no surt a cap dels dos llocs.

## Foto (`fitxers`)

`lat` i `lon` ja existeixen (0003) i s'omplen en pujar la foto. Només es llegeixen, i només les de fotos
visibles del lloc. La proposta es calcula cada vegada i no es desa.

## Només a la memòria de l'app

- El mode de «Llocs» (fotos o mapa) i la zona: es conserven en anar i tornar d'un lloc. Des de l'Inici
  es torna a fotos.
- Els resultats de les cerques per nom, mentre joO és obert.
