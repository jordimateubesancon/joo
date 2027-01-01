# Tasks: Eliminar per sempre una foto amagada

**Input**: Design documents from `/specs/003-eliminar-amagades/`

**Tests**: obligatoris (principi VII): s'escriuen abans i s'han de veure fallar.

## Phase 1: Setup

- [X] T001 Engegar Supabase local (`supabase/config.jsonc`)

## Phase 2: User Story 2 - No perdre cap record per error (P1)

Va primer: la història 1 no pot existir sense aquestes proteccions.

- [X] T002 [P] [US2] Tests a `tests/bd/eliminar.test.js`: visible, barrejada, tornada a mostrar, un altre joO (FR-005, FR-008)
- [X] T003 [P] [US2] Tests a `tests/fotos.test.js`: avís i dir que no (FR-002, FR-003)

## Phase 3: User Story 1 - Eliminar de debò una foto amagada (P1) 🎯 MVP

- [X] T004 [P] [US1] Tests a `tests/bd/eliminar.test.js`: amagada en un element, diverses, la resta intacta, repetir (FR-004, FR-007)
- [X] T005 [P] [US1] Tests a `tests/bd/fitxers.test.js`: imatge protegida, error i segon intent (FR-004, FR-006, FR-009)
- [X] T006 [P] [US1] Tests a `tests/fotos.test.js`: accions, advertiments i tancament (FR-001, FR-009, FR-010)
- [X] T007 [US1] `supabase/migrations/0007_eliminar_amagades.sql`, aplicada a la base local
- [X] T008 [US1] `eliminaFotos(fotos)` a `src/api.js`
- [X] T009 [US1] Regles i avisos a `src/fotos.js`
- [X] T010 [US1] `src/pantalles/AvisEliminacio.jsx`, `src/pantalles/Fotos.jsx` i `src/App.jsx`

## Phase 4: Polish

- [X] T011 [P] Actualitzar `README.md`
- [X] T012 Passar `npm test`, `npm run test:bd` i `npm run build`; comprovar el bloqueig amb dues sessions alhora i que no hi ha dades reals a `src/`, `tests/` ni `specs/`
- [X] T013 Prova al navegador: `specs/003-eliminar-amagades/quickstart.md`
- [X] T014 Quan en Jordi ho demani: commit, push, pull request i, al projecte real, `supabase/migrations/0007_eliminar_amagades.sql`

## Dependencies

T001 → T002 a T006 (en paral·lel) → T007 → T008 → T009 → T010 → T011 a T014.
