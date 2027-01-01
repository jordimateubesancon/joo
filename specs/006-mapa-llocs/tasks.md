# Tasks: Mapa dels llocs

**Input**: Design documents from `/specs/006-mapa-llocs/`

**Tests**: obligatoris (principi VII): s'escriuen abans del codi i s'han de veure fallar pel motiu esperat.

**Organització**: una fase per història. Cada una acaba amb una cosa que es pot provar sola.

## Phase 1: Setup

- [X] T001 Instal·lar `leaflet@1.9.4`, versió exacta, a `package.json` i `package-lock.json`
- [X] T002 Engegar Supabase local (`supabase/config.jsonc`) i comprovar que `npm test` i `npm run test:bd` passen abans de tocar res

## Phase 2: Foundational

La posició i el mapa buit, que fan servir totes les històries.

- [X] T003 Tests a `tests/mapa.test.js`: `posicioDe(element)` dona `{ lat, lon }` o `null`. Vàlida: «`lat` entre -90 i 90, `lon` entre -180 i 180, tots dos números»; una de no vàlida compta com si no hi fos
- [X] T004 `posicioDe` i `esPosicio` a `src/mapa.js` (NOU, sense React ni Leaflet)
- [X] T005 `src/pantalles/llencMapa.js` (NOU): carrega Leaflet i el seu CSS amb `import()` només en obrir un mapa; crea el mapa amb les imatges de `VITE_MAPA_URL` o, per defecte, `https://tile.openstreetmap.org/{z}/{x}/{y}.png`; cita «© OpenStreetMap contributors» sempre visible; avisa si falla la càrrega o les imatges, i retira l'avís si tornen; destrueix el mapa en sortir

## Phase 3: User Story 1 - Dir on és un lloc tocant el mapa (P1) 🎯 MVP

**Objectiu**: posar, corregir i treure la posició d'un lloc des d'«Edita».

**Prova independent**: posar-la, corregir-la i treure-la, i comprovar-ho en tornar a «Edita».

- [X] T006 [P] [US1] Tests a `tests/bd/posicio.test.js`: posar i corregir deixen només l'última; treure elimina la clau `posicio` i conserva nom, altres atributs, fotos, connexions i notes; una posició no vàlida es rebutja; si un altre atribut ha canviat mentrestant, no es perd (FR-009, FR-012, FR-013)
- [X] T007 [P] [US1] Tests a `tests/mapa.test.js`, llegint el codi: la secció és a `Fitxa.jsx` i només per a `lloc`, `Vista.jsx` no en té cap, i desar o crear un element no exigeix posició (FR-008, FR-014)
- [X] T008 [US1] `posaPosicio(id, posicio | null)` a `src/api.js`: rellegeix els atributs abans de desar, com `posaGenere`
- [X] T009 [US1] `src/pantalles/PosaPosicio.jsx` (NOU): botó per obrir el mapa; tocar marca un punt provisional; «Posa-l'hi aquí» el desa i «Cancel·la» el descarta; «Treu del mapa» si en té
- [X] T010 [US1] Secció «Al mapa» a `src/pantalles/Fitxa.jsx`, només si `fitxa.tipus === 'lloc'`. En desar la posició, actualitzar `fitxa.atributs` sense tocar `form`, perquè ni el text a mig escriure ni la posició es perdin (FR-013)
- [X] T011 [US1] Estils a `src/estils.css`: mapa amb alçada fixa, botons prou grans per al dit, i cap capa del mapa per sobre del `Visor`

**Checkpoint**: passos 2 i 3 de `quickstart.md`.

## Phase 4: User Story 2 - Mirar els llocs en un mapa (P1)

**Objectiu**: triar «Mapa» a «Llocs», obrir un lloc i tornar-hi.

**Prova independent**: amb tres llocs, dos amb posició, obrir el mapa, entrar en un i tornar.

- [X] T012 [US2] Tests de càlcul a `tests/mapa.test.js`: `reparteix(elements, cerca)` dona `{ alMapa, altres }`; els de «No surt al graf» i els d'altres tipus no surten enlloc; amb cerca i sense, els dos grups sumen els de «Llocs» en fotos (FR-002, FR-006, FR-007, SC-004)
- [X] T013 [US2] Tests de càlcul a `tests/mapa.test.js`: `agrupa(punts, distancia)` ajunta els que es tapen a la pantalla, també al mateix punt, i cada lloc surt en un grup i només un (FR-005)
- [X] T014 [US2] Tests a `tests/mapa.test.js`, llegint el codi: selector només per a llocs; des de l'Inici s'obre en fotos; mode i zona viuen a `App.jsx`; el nom és `nomGraf`; «Altres llocs» no porta recompte ni cap text que digui que falti res (FR-001, FR-003, FR-004, FR-007, SC-005)
- [X] T015 [US2] `reparteix` i `agrupa` a `src/mapa.js`, aprofitant `deTipus` de `src/inici.js`
- [X] T016 [US2] `src/pantalles/Mapa.jsx` (NOU): cada lloc amb foto, o la icona, i nom, posats com a nodes de text i mai com a HTML; es recalculen els grups en canviar l'apropament; tocar un grup obre la llista per triar. A sota, «Altres llocs» amb les targetes de `Tipus.jsx`, només si n'hi ha
- [X] T017 [US2] Zona a `src/pantalles/Mapa.jsx`: encabir els llocs en obrir i quan canvia la cerca, sense acostar-se més que a escala de poble; en tornar d'un lloc, la zona d'abans; sense cap posició, vista general d'Europa
- [X] T018 [US2] Selector «Fotos / Mapa» sota el títol a `src/pantalles/Tipus.jsx`; mode i zona a `src/App.jsx`, que tornen a fotos i a cap zona en entrar des de l'Inici
- [X] T019 [US2] Estils a `src/estils.css`: selector, fotos al mapa, grups i llista; a un mòbil petit s'ha de veure el començament d'«Altres llocs»

**Checkpoint**: passos 1 i 4 a 7 de `quickstart.md`.

## Phase 5: User Story 3 - Confirmar la posició que diuen les fotos (P2)

**Objectiu**: posar la posició amb un toc quan les fotos en porten.

**Prova independent**: un lloc amb fotos amb posició, un altre sense i un amb fotos de dos indrets.

- [X] T020 [P] [US3] Tests a `tests/mapa.test.js`: `proposta(fotos)` dona `null` si cap foto en porta; quatre juntes i una lluny, l'indret de les quatre; grups a menys de 500 m i el punt mitjà; en un empat, la primera foto (FR-010)
- [X] T021 [P] [US3] Tests a `tests/bd/posicio.test.js`: `carregaFitxa` dona `lat` i `lon` de les fotos visibles i no dona les amagades; carregar la fitxa no desa cap posició (FR-010, FR-011)
- [X] T022 [US3] Afegir `lat, lon` a les fotos de `carregaFitxa`, a `src/api.js`
- [X] T023 [US3] `proposta` a `src/mapa.js`
- [X] T024 [US3] A `src/pantalles/PosaPosicio.jsx`: si el lloc no té posició i hi ha proposta, el mapa surt obert amb el punt i «Ho diuen les fotos»; un sol toc la confirma (SC-002). Sense proposta, cap avís

**Checkpoint**: pas 8 de `quickstart.md`.

## Phase 6: User Story 4 - Buscar el lloc pel nom (P3)

**Objectiu**: anar a la zona escrivint el nom d'un poble.

**Prova independent**: buscar un poble, triar-ne un resultat i confirmar-lo; repetir-ho sense connexió.

- [X] T025 [US4] Tests a `tests/mapa.test.js`, amb `fetch` simulat: `cercaLloc(text)` envia només `q`, `format=jsonv2`, `limit=5` i `accept-language=ca`; converteix `lat` i `lon` de text a número; no repeteix una cerca ja feta; no envia res si el text és buit; si falla, l'error no porta cap codi (FR-015, FR-016, FR-017)
- [X] T026 [US4] Tests a `tests/mapa.test.js`, llegint el codi: només es busca en enviar el formulari, mai en escriure; el camp comença buit; se cita OpenStreetMap sota els resultats (FR-015, FR-018)
- [X] T027 [US4] `cercaLloc` a `src/mapa.js`, amb `VITE_CERCA_URL` o, per defecte, `https://nominatim.openstreetmap.org/search`
- [X] T028 [US4] Cerca a `src/pantalles/PosaPosicio.jsx`: camp buit amb l'ajuda «un poble, una platja…»; «Busca» aturat mentre busca (el segon entre peticions el garanteix `cercaLloc`); resultats amb el nom sencer; triar-ne un hi porta el mapa i marca el punt provisional; sense resultats o si falla, ho diu i es pot continuar tocant. No pot ser un `<form>` dins del de dades de `Fitxa.jsx`

**Checkpoint**: pas 9 de `quickstart.md`.

## Phase 7: Polish

- [X] T029 [P] `VITE_MAPA_URL` i `VITE_CERCA_URL`, opcionals, a `.env.example` i `.github/workflows/publica.yml`. Si la variable de GitHub no existeix arriba buida: ha de valer l'adreça per defecte
- [X] T030 [P] Actualitzar `README.md`: el mapa, les dues variables i l'enllaç a les condicions d'ús dels dos serveis
- [X] T031 Passar `npm test`, `npm run test:bd` i `npm run build`; comprovar que Leaflet queda en un fitxer a part i que no hi ha dades reals a `src/`, `tests/` ni `specs/`
- [X] T032 Prova al navegador contra Supabase local: tot `specs/006-mapa-llocs/quickstart.md`, també en mòbil petit i sense connexió. Abans, comprovar que l'app apunta a `127.0.0.1`
- [X] T033 Quan en Jordi ho demani: commit, push i pull request. Cap migració

## Dependencies

```text
T001, T002 → T003 → T004 → T005 → US1 i US2
US1 (T006 a T011) → US3 (T020 a T024)
                  → US4 (T025 a T028)
US2 (T012 a T019)
Totes → T029 a T033
```

- US2 no depèn del codi de US1, però sense US1 cal posar les posicions a mà a la base local per provar-la.
- US3 i US4 no depenen l'una de l'altra, però totes dues canvien `PosaPosicio.jsx`: una després de l'altra.
- Dins de cada història, els tests primer.

## Parallel Examples

- US1: T006 i T007 (fitxers de test diferents).
- US3: T020 i T021 (fitxers de test diferents).
- Final: T029 i T030.
- US2 i US4: cap; comparteixen `tests/mapa.test.js`, `src/mapa.js` o la mateixa pantalla.

## Implementation Strategy

1. **MVP**: fases 1 a 3. Ja es poden posar posicions, encara que no hi hagi on mirar-les.
2. **Primera entrega útil per a la conversa**: fins a la fase 4.
3. US3 i US4 estalvien feina en posar posicions; es poden deixar per després sense trencar res.
