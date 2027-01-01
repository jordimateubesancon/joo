# Implementation Plan: Eliminar per sempre una foto amagada

**Branch**: `eliminar-amagades` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-eliminar-amagades/spec.md`

## Summary

`elimina_fotos` acceptarà també les fotos amagades. L'app n'esborra primer les dades i després els
fitxers, comprova que ja no hi siguin i, si no ha pogut, ho diu i deixa tornar-ho a provar.

## Technical Context

**Language/Version**: JavaScript (ESM), React 19; SQL i PL/pgSQL

**Primary Dependencies**: les que ja hi ha; cap de nova

**Storage**: Supabase; canvia una funció, cap taula ni columna

**Testing**: Vitest: `npm test` i, contra Supabase local, `npm run test:bd`

**Target Platform**: navegador (mòbil, tauleta i ordinador)

**Project Type**: aplicació web sense servidor propi

**Performance Goals**: cap de nou

**Constraints**: eliminar no té marxa enrere; cap foto visible que hagi sortit en un element es pot perdre

**Scale/Scope**: 1 pantalla, 1 migració

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principi | Resultat, abans i després del disseny |
|---|---|
| I. Simplicitat | Passa: cap columna ni dependència; el que queda per esborrar només es recorda mentre joO és obert |
| II. Mai un examen | No hi afecta |
| III. Suporta la conversa | No hi afecta |
| IV. Sensorial i constant | Passa: l'acció nova va després de la que ja hi ha |
| V. Una sola pantalla | Passa: acció i avisos, només a «Fotos» |
| VI. S'amaguen | Passa amb la versió 2.0.0: amagada, en un segon pas i amb confirmació |
| VII. Tests | Passa: taula de sota |
| VIII. Repositori públic | Passa: dades inventades |
| IX. En Jordi decideix | Passa: la 0007 al projecte real, quan ho demani |

### Requisits i tests

| Requisit | Test |
|---|---|
| FR-001, FR-002, FR-003, FR-010 | `tests/fotos.test.js` |
| FR-004, FR-006 | `tests/bd/fitxers.test.js` i `tests/bd/eliminar.test.js` |
| FR-005, FR-007, FR-008 | `tests/bd/eliminar.test.js` |
| FR-009 | `tests/fotos.test.js` i `tests/bd/fitxers.test.js` |

## Project Structure

### Documentation (this feature)

```text
specs/003-eliminar-amagades/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

No hi ha `contracts/`: l'app no exposa cap interfície a tercers.

### Source Code (repository root)

```text
src/
├── App.jsx                      # recorda el que queda per esborrar i vigila el tancament
├── api.js                       # eliminaFotos(fotos)
├── fotos.js                     # acció, avisos i vigilaTancament
└── pantalles/
    ├── AvisEliminacio.jsx       # NOU
    └── Fotos.jsx
supabase/migrations/0007_eliminar_amagades.sql   # NOU
tests/fotos.test.js, tests/bd/eliminar.test.js, tests/bd/fitxers.test.js
README.md
```

**Structure Decision**: es manté l'estructura actual.
