# Tasks: Veure les fotos amagades i tornar-les a mostrar

**Input**: Design documents from `/specs/002-fotos-amagades/`

**Tests**: obligatoris (principi VII): s'escriuen abans i s'han de veure fallar.

## Phase 1: Setup

- [X] T001 Crear la branca `fotos-amagades` i engegar Supabase local (`supabase/config.jsonc`)

## Phase 2: User Story 1 - Recuperar una foto amagada (P1) 🎯 MVP

**Independent Test**: amagar una foto d'un element, trobar-la a «Amagades» i tornar-la a mostrar.

- [X] T002 [P] [US1] Tests a `tests/fotos.test.js`: filtres, números, accions, estat inicial i tria buida (FR-001 a FR-005, FR-007, FR-010). Veure'ls fallar
- [X] T003 [P] [US1] Tests a `tests/bd/amagades.test.js`: carregar, tornar a mostrar, ordre, treta abans, element eliminat, repetir i un altre joO (FR-002, FR-003, FR-006). Veure'ls fallar
- [X] T004 [US1] `perFiltre`, `accions`, `INICI` i `ambFiltre` a `src/fotos.js`
- [X] T005 [US1] `carregaFotos` amb `amagada`, i `mostra(ids)`, a `src/api.js`
- [X] T006 [US1] Els tres botons a `src/pantalles/FiltresFotos.jsx`
- [X] T007 [US1] Fer-ho servir a `src/pantalles/Fotos.jsx`, també en pujar fotos

## Phase 3: User Story 2 - Saber on tornarà (P2)

**Independent Test**: l'avís d'amagar diu on serà, i a «Amagades» surt el nom de l'element.

- [X] T008 [P] [US2] Tests de l'avís a `tests/fotos.test.js` (FR-009) i dels noms a `tests/bd/amagades.test.js` (FR-008). Veure'ls fallar
- [X] T009 [US2] L'avís a `src/fotos.js` i a `src/pantalles/Fotos.jsx`

## Phase 4: Polish

- [X] T010 [P] Actualitzar `README.md`
- [X] T011 Passar `npm test`, `npm run test:bd` i `npm run build`, i comprovar que no hi ha dades reals a `src/`, `tests/` ni `specs/`
- [X] T012 Comprovació a mà, feta per Claude al navegador a petició d'en Jordi: `specs/002-fotos-amagades/quickstart.md`
- [X] T013 Quan en Jordi ho demani: commit, push i pull request de `specs/002-fotos-amagades/` i el codi

## Dependencies

T001 → T002 i T003 (en paral·lel) → T004 → T005 i T006 → T007 → T008 → T009 → T010-T013.

La US2 es recolza en la US1: els noms surten a «Amagades». Es publiquen juntes.
