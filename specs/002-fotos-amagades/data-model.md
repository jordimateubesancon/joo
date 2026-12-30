# Data Model: Veure les fotos amagades i tornar-les a mostrar

Cap canvi a l'esquema.

- **Foto** (`nodes`, tipus `mitja`): `amagat` cert = amagada de tota l'app, menys d'«Amagades».
- **Aparició** (`vincles`, tipus `mostra`): `amagat` cert = treta d'aquell element.

| Acció | `nodes.amagat` de la foto | Vincles |
|---|---|---|
| «Amaga» | cert | no canvien |
| «Torna-les a mostrar» | fals | no canvien |
| «Treu d'aquí» (fitxa) | no canvia | el d'aquell element, amagat |

Una foto amagada tornarà a sortir als elements visibles amb qui tingui un vincle visible.

Filtres: «Per dir de què són» (visibles sense element), «Totes» (visibles) i «Amagades».
