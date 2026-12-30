# Tasks: Treure una foto de la fitxa no l'esborra, l'amaga

**Input**: Design documents from `/specs/001-treure-foto-amaga/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: obligatoris (principi VII). Cada test s'escriu abans del codi i s'ha de veure fallar pel
motiu esperat. Si comprova una cosa que l'app ja fa bé, es fa fallar trencant el codi un moment i
desfent-ho després.

**Organization**: les tasques van agrupades per història, per poder-les fer i provar per separat.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: es pot fer en paral·lel (fitxers diferents, sense dependències pendents)
- **[Story]**: història a la qual pertany (US1, US2)

**Regles per a totes les tasques**: mai `supabase link` ni `--remote`; cap dada real; cap commit,
push ni migració al projecte real si en Jordi no ho demana.

---

## Phase 1: Setup (Supabase local)

- [X] T001 Afegir la CLI `supabase` a `devDependencies` de `package.json` amb `npm install --save-dev supabase`
- [X] T002 Crear `supabase/config.jsonc` amb `npx supabase init`, sense sobreescriure cap fitxer existent; posar `enabled = false` a `db.seed` i comprovar que `supabase/.gitignore` ignora els fitxers temporals
- [X] T003 Engegar amb `npx supabase start` i executar `npx supabase db reset` (local); comprovar que s'apliquen en ordre `supabase/migrations/0001_prototip1.sql` a `supabase/migrations/0005_animals.sql`. Si la CLI no n'accepta els noms o alguna falla, aturar-se i consultar-ho amb en Jordi: no canviar-les

---

## Phase 2: Foundational (tests contra la base local)

**⚠️ CRITICAL**: cap test de `tests/bd/` es pot executar fins que T004 i T005 estiguin fetes. Vitest
carrega sol les variables `VITE_*` de `.env`, que apunten al projecte real.

- [X] T004 Crear `vitest.bd.config.js`: només inclou `tests/bd/**`, no carrega cap `.env` (`envDir` a una carpeta sense `.env`) i executa els fitxers d'un en un. A `package.json`, afegir `"test:bd": "vitest run --config vitest.bd.config.js"` i excloure `tests/bd/**` de `"test"`
- [X] T005 Crear `tests/bd/local.js` i `tests/bd/entorn.js`: llegeix l'adreça i les claus de `npx supabase status -o env`; llança un error si l'amfitrió no és `127.0.0.1` o `localhost`, o si Supabase no està engegat (dient com engegar-lo). Ofereix funcions per crear un joO, un membre amb sessió, un element i una foto amb els seus fitxers al bucket `mitjans`, tot inventat, i fa que `src/supabase.js` vagi contra la base local
- [X] T006 Crear `tests/bd/entorn.test.js`: una adreça no local es rebutja abans de cap petició, i un membre amb sessió només llegeix el seu joO

**Checkpoint**: `npm test` passa amb Docker aturat i `npm run test:bd` passa amb Supabase local

---

## Phase 3: User Story 1 - Treure una foto d'un element sense perdre-la (Priority: P1) 🎯 MVP

**Goal**: des de la fitxa, una foto només es pot treure d'aquell element, i es queda a «Fotos».

**Independent Test**: treure d'un element una foto que només surt allà; ja no hi surt, és a «Fotos» i
es pot tornar a afegir.

### Tests for User Story 1 ⚠️

- [X] T007 [P] [US1] Crear `tests/fitxa.test.js` (FR-003): `src/pantalles/Fitxa.jsx` no fa servir `eliminaFotos` ni `eliminaTriades` i manté «Treu d'aquí». Veure'l fallar
- [X] T008 [P] [US1] Crear `tests/bd/treure.test.js` amb `treuFotos`, `carregaFotos`, `carregaFitxa` i `afegeixAElement` de `src/api.js`: la foto deixa de sortir en aquell element i prou (FR-001); continua a «Fotos», sense element si no en té cap més (FR-002); el vincle queda amagat, no esborrat (FR-005); es pot tornar a afegir i surt una sola vegada (FR-004); si era la principal, ho passa a ser la següent. Veure'l fallar trencant `treuFotos` un moment

### Implementation for User Story 1

- [X] T009 [US1] A `src/pantalles/Fitxa.jsx`, treure el botó «Elimina» de les fotos triades, `eliminaTriades` i els imports que en quedin sense ús. No tocar l'«Elimina» de l'element ni moure cap altre botó
- [X] T010 [US1] A `src/api.js`, treure `fotosCompartides`, que ja no fa servir ningú

**Checkpoint**: T007 i T008 passen; la història 1 funciona sola

---

## Phase 4: User Story 2 - Eliminar només les fotos pujades per error (Priority: P2)

**Goal**: només es pot eliminar una foto que no hagi sortit mai a cap element, i la base de dades ho
fa complir.

**Independent Test**: a «Fotos», una foto acabada de pujar es pot eliminar; una que s'ha tret d'un
element, només amagar.

### Tests for User Story 2 ⚠️

- [X] T011 [P] [US2] Crear `tests/fotos.test.js` per a `src/fotos.js`: `haSortit` és cert amb qualsevol vincle, també amagat o amb l'element amagat (FR-005); `esPotEliminar` és fals amb la tria buida o si alguna foto ha sortit (FR-006); `eliminaAmbConfirmacio` avisa que no es podran recuperar i, sense acceptar, no elimina res (FR-008). Veure'l fallar
- [X] T012 [P] [US2] Crear `tests/bd/eliminar.test.js` (FR-007): `elimina_fotos` elimina una foto mai sortida i en retorna les rutes; rebutja una foto en un element, una de treta i una amb l'element amagat; amb una petició barrejada no n'elimina cap; rebutja fotos d'un altre joO; després d'un rebuig, foto, vincles i fitxers hi són. Veure'l fallar
- [X] T013 [P] [US2] Crear `tests/bd/fitxers.test.js` (FR-007): un membre no pot esborrar del bucket `mitjans` una ruta que consti a `fitxers.ruta` ni a `fitxers.miniatura`; `eliminaFotos` de `src/api.js` sí que esborra els dos fitxers d'una foto mai sortida. Comprovar-ho mirant si el fitxer hi és, no només si hi ha error. Veure'l fallar

### Implementation for User Story 2

- [X] T014 [P] [US2] Crear `src/fotos.js` amb `haSortit(vincles)`, `esPotEliminar(fotos, triades)` i `eliminaAmbConfirmacio(triades, confirma, elimina)`
- [X] T015 [US2] Crear `supabase/migrations/0006_fotos_que_han_sortit.sql`: refer `public.elimina_fotos` perquè rebutgi la petició sencera «si alguna foto té un vincle, amagat o no», i no esborri mai vincles; mantenir-ne la comprovació de membre i els permisos; refer la política «mitjans: membres eliminen» perquè demani ser membre del joO «i que la ruta no consti a `fitxers.ruta` ni a `fitxers.miniatura`». Que es pugui executar sencera al SQL Editor
- [X] T016 [US2] Aplicar-la a la base local amb `npx supabase db reset` i veure passar `tests/bd/eliminar.test.js` i `tests/bd/fitxers.test.js`
- [X] T017 [US2] A `carregaFotos` de `src/api.js`, afegir `haSortit` a cada foto a partir dels vincles que ja arriben, i ampliar `tests/bd/treure.test.js`: una foto treta el té cert; una mai sortida, fals. Actualitzar el comentari d'`eliminaFotos`
- [X] T018 [US2] A `src/pantalles/Fotos.jsx`, fer servir `esPotEliminar` i `eliminaAmbConfirmacio`: «Elimina» si cap de les triades no ha sortit mai; si no, «Amaga», al mateix lloc que ara. Actualitzar el comentari del capdamunt

**Checkpoint**: tots els tests passen; les dues històries funcionen

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T019 [P] Actualitzar `README.md`: la fitxa ja no elimina fotos, la regla nova («que no hagi sortit mai a cap element»), la migració 0006 a les dues llistes, `src/fotos.js`, i com passar `npm test` i `npm run test:bd`
- [X] T020 Executar `npm test`, `npm run test:bd` i `npm run build`, i comprovar que no hi ha cap dada real ni cap clau entre els canvis
- [X] T021 Fer amb en Jordi la comprovació a mà de `specs/001-treure-foto-amaga/quickstart.md`, amb fotos de prova
- [ ] T022 Quan en Jordi ho demani: commit, executar `supabase/migrations/0006_fotos_que_han_sortit.sql` al projecte real i, després, push

---

## Dependencies & Execution Order

- **Setup (T001-T003)**: en ordre. T003 decideix si es pot continuar.
- **Foundational (T004-T006)**: després del Setup; bloqueja tots els tests de `tests/bd/`.
- **US1 (T007-T010)**: T007 no depèn de Supabase; T008 necessita T006. T009 abans de T010.
- **US2 (T011-T018)**: es pot provar sense la US1. T014 després de T011; T015 després de T012 i T013;
  T016 després de T015; T017 després de T008 i T014; T018 després de T014 i T017.
- **Polish (T019-T022)**: al final, en ordre.

### Parallel Opportunities

- US1: T007 i T008.
- US2: T011, T012 i T013; T014 i T015, un cop els seus tests fallen.

### Parallel Example: User Story 2

```text
T011 tests/fotos.test.js
T012 tests/bd/eliminar.test.js
T013 tests/bd/fitxers.test.js
```

Els fitxers es poden escriure alhora; `npm run test:bd` s'executa d'un en un, amb una sola base local.

## Implementation Strategy

1. **MVP**: Setup, Foundational i US1. La fitxa ja no pot esborrar cap record.
2. **US2**: tanca el camí que queda, treure una foto i eliminar-la des de «Fotos».
3. Publicar-ho junt: amb la US1 sola, l'altre camí continua obert.
