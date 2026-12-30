# Research: Veure les fotos amagades i tornar-les a mostrar

## 1. On torna una foto

- **Decision**: posar `nodes.amagat` a fals i prou.
- **Rationale**: amagar no toca els vincles. Els que es van treure abans continuen amagats i no
  tornen; l'ordre és al vincle i no es perd.
- **Alternatives considered**: guardar on sortia en amagar-la (dada duplicada).

## 2. Com es carreguen

- **Decision**: una sola consulta porta totes les fotos, amb `amagada`; els filtres se separen a
  l'app.
- **Rationale**: calen els números dels tres filtres. Només «Fotos» fa servir `carregaFotos`.
- **Alternatives considered**: carregar les amagades en triar el filtre (una altra consulta per al
  número). Si mai pesa, es pot fer.

## 3. Com es prova la pantalla

- **Decision**: regles pures a `src/fotos.js`, i els botons amb `react-dom/server`.
- **Rationale**: no cal cap dependència nova.
- **Alternatives considered**: un navegador simulat (jsdom), per a una sola pantalla.
