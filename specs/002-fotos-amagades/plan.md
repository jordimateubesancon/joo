# Implementation Plan: Veure les fotos amagades i tornar-les a mostrar

**Branch**: `fotos-amagades` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-fotos-amagades/spec.md`

## Summary

«Fotos» guanya un tercer filtre, «Amagades», amb una sola acció: tornar-les a mostrar. Amagar una
foto només posa `nodes.amagat` a cert i no toca els vincles; desfer-ho la torna on era. Cap migració.

## Technical Context

**Language/Version**: JavaScript (ESM), React 19

**Primary Dependencies**: les que ja hi ha; cap de nova

**Storage**: Supabase; cap canvi a l'esquema ni als permisos

**Testing**: Vitest: `npm test` i, contra Supabase local, `npm run test:bd`

**Target Platform**: navegador (mòbil, tauleta i ordinador)

**Project Type**: aplicació web sense servidor propi

**Performance Goals**: cap consulta afegida

**Constraints**: les amagades no poden sortir en cap vista que es miri amb la protagonista

**Scale/Scope**: centenars de fotos; 1 pantalla

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principi | Resultat, abans i després del disseny |
|---|---|
| I. Simplicitat | Passa: cap taula, migració ni dependència nova |
| II. Mai un examen | No hi afecta |
| III. Suporta la conversa | No hi afecta |
| IV. Sensorial i constant | Passa: filtre nou al final; els altres no es mouen; hi és també amb zero |
| V. Una sola pantalla | Passa: només a «Fotos», pantalla de gestió, i només si es demana |
| VI. S'amaguen | Passa: el reforça |
| VII. Tests | Passa: taula de sota |
| VIII. Repositori públic | Passa: dades inventades |
| IX. En Jordi decideix | Passa |

### Requisits i tests

| Requisit | Test |
|---|---|
| FR-001, FR-004, FR-005, FR-007, FR-009, FR-010 | `tests/fotos.test.js` |
| FR-002, FR-003 | `tests/fotos.test.js` i `tests/bd/amagades.test.js` |
| FR-006, FR-008 | `tests/bd/amagades.test.js` |

## Project Structure

### Documentation (this feature)

```text
specs/002-fotos-amagades/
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
├── api.js                     # carregaFotos porta les amagades; nova mostra(ids)
├── fotos.js                   # filtres, accions, canvi de filtre i avís
└── pantalles/
    ├── FiltresFotos.jsx       # NOU: els tres botons
    └── Fotos.jsx
tests/
├── fotos.test.js
└── bd/amagades.test.js        # NOU
README.md
```

**Structure Decision**: es manté l'estructura. Els botons van en un fitxer a part perquè `Fotos.jsx`
carrega el client de Supabase, i `npm test` ha de funcionar sense adreça ni claus.
