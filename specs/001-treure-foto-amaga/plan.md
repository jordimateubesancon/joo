# Implementation Plan: Treure una foto de la fitxa no l'esborra, l'amaga

**Branch**: `especificacions` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-treure-foto-amaga/spec.md`

## Summary

La fitxa deixa d'oferir «Elimina»: només treu la foto d'aquell element. «Fotos» només permet
eliminar les que no han sortit mai a cap element, i la base de dades ho fa complir. No cal cap taula
ni columna: els vincles amagats ja guarden on ha sortit cada foto. Les regles de la base de dades es
proven amb Supabase local.

## Technical Context

**Language/Version**: JavaScript (ESM), React 19; SQL i PL/pgSQL (Postgres de Supabase)

**Primary Dependencies**: Vite, `@supabase/supabase-js`; nova, només de desenvolupament: `supabase`
(la CLI)

**Storage**: Supabase: Postgres i el bucket privat `mitjans`

**Testing**: Vitest. `npm test`, sense res engegat; `npm run test:bd`, contra Supabase local (Docker)

**Target Platform**: navegador (mòbil, tauleta i ordinador); lloc estàtic a GitHub Pages

**Project Type**: aplicació web sense servidor propi

**Performance Goals**: cap de nou; cap consulta afegida

**Constraints**: els tests no poden tocar mai el projecte real; repositori públic, dades inventades

**Scale/Scope**: una família, centenars d'elements; 2 pantalles, 1 migració

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principi | Abans | Després del disseny |
|---|---|---|
| I. Simplicitat | Passa amb justificació: Supabase local | Igual; vegeu Complexity Tracking |
| II. Mai un examen | No hi afecta | Passa |
| III. Suporta la conversa | No hi afecta | Passa |
| IV. Sensorial i constant | Passa | Desapareix un botó; la resta es queden on són |
| V. Una sola pantalla | Passa | Tot passa a «Edita» i a «Fotos» |
| VI. S'amaguen | És l'objectiu | Passa; la migració no toca cap dada |
| VII. Tests | Passa | Cada requisit té test (taula de sota) |
| VIII. Repositori públic | Passa | Dades de prova inventades; cap clau al repositori |
| IX. En Jordi decideix | Passa | La 0006 real, els commits i els push, quan ho demani |

**Lectura del principi IX**: aplicar migracions a la base local, que és d'usar i llençar, forma part
dels tests. El que només es fa quan en Jordi ho demana és aplicar-les al projecte real.

### Requisits i tests

| Requisit | Test | On |
|---|---|---|
| FR-001, FR-002, FR-004, FR-005 | Treure, comprovar «Fotos» i els altres elements, i tornar a afegir | `tests/bd/` |
| FR-003 | La fitxa no fa servir cap funció d'eliminar fotos | `tests/fitxa.test.js` |
| FR-006 | `esPotEliminar`: mai sortida, treta, tria barrejada, tria buida | `tests/fotos.test.js` |
| FR-007 | La funció rebutja la petició sencera; el bucket no deixa esborrar un fitxer en ús | `tests/bd/` |
| FR-008 | El text de confirmació avisa, i sense acceptar no s'elimina res | `tests/fotos.test.js` |

## Project Structure

### Documentation (this feature)

```text
specs/001-treure-foto-amaga/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md             # el crearà /speckit-tasks
```

No hi ha `contracts/`: l'app no exposa cap interfície a tercers. El comportament d'`elimina_fotos`
és a `data-model.md`.

### Source Code (repository root)

```text
src/
├── fotos.js                 # NOU: haSortit, esPotEliminar, confirmació d'eliminar
├── api.js                   # carregaFotos afegeix haSortit; fora fotosCompartides
└── pantalles/
    ├── Fitxa.jsx            # fora «Elimina» de les fotos i eliminaTriades
    └── Fotos.jsx            # «Elimina» o «Amaga» segons esPotEliminar
supabase/
├── config.jsonc              # NOU: configuració local, sense secrets
└── migrations/
    └── 0006_fotos_que_han_sortit.sql   # NOU
tests/
├── fotos.test.js            # NOU
├── fitxa.test.js            # NOU
└── bd/                      # NOU: contra Supabase local
vitest.bd.config.js          # NOU: tests/bd, sense llegir .env
package.json                 # CLI de Supabase i ordre test:bd
README.md                    # regla nova, migració 0006 i com passar els tests
```

**Structure Decision**: es manté l'estructura actual. Els tests que necessiten Docker van a part, a
`tests/bd/`, perquè `npm test` continuï anant sense res engegat.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Supabase local (CLI, Docker i una segona ordre de tests) | FR-007 depèn de permisos, sessió i fitxers de Supabase, i el principi VII demana provar-ho | PGlite és més simple, però simula `auth` i `storage`. En Jordi ha triat Supabase local: s'ajusta a l'stack i serveix per aprendre'n |
