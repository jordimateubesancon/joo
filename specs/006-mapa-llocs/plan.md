# Implementation Plan: Mapa dels llocs

**Branch**: `mapa-llocs` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-mapa-llocs/spec.md`

## Summary

La posició es desa als atributs del lloc, sense migració. «Llocs» guanya un selector «Fotos / Mapa»
i «Edita» una secció per posar la posició: tocant el mapa, buscant un nom o confirmant la proposta de
les fotos. El mapa es fa amb Leaflet; els càlculs, en un mòdul a part.

## Technical Context

**Language/Version**: JavaScript (ESM), React 19

**Primary Dependencies**: les que ja hi ha i una de nova, Leaflet 1.9.4

**Storage**: Supabase; `nodes.atributs.posicio`, sense taules ni columnes noves

**Testing**: Vitest: `npm test` i, contra Supabase local, `npm run test:bd`

**Target Platform**: navegador (mòbil, tauleta i ordinador)

**Project Type**: aplicació web sense servidor propi

**Performance Goals**: qui no obre cap mapa no descarrega Leaflet

**Constraints**: condicions d'ús de Nominatim i de les imatges d'OpenStreetMap (research.md, 4 i 5)

**Scale/Scope**: 1 pantalla ampliada, 2 components i 1 mòdul de càlcul nous; desenes de llocs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principi | Resultat, abans i després del disseny |
|---|---|
| I. Simplicitat | Passa amb justificació: una dependència (taula del final). Cap taula, migració ni servidor |
| II. Mai un examen | Passa: el mapa no pregunta res |
| III. Suporta la conversa | Passa: cap posició és obligatòria |
| IV. Sensorial i constant | Passa: «Llocs» s'obre en fotos, com sempre; el selector va sempre sota el títol |
| V. Una sola pantalla | Passa: posar la posició i les propostes, només a «Edita»; «Altres llocs» no diu que falti res |
| VI. S'amaguen | Passa: treure la posició no toca cap record. La posició treta no es conserva: és una dada que posem nosaltres, com el «Quan» |
| VII. Tests | Passa: taula de sota |
| VIII. Repositori públic | Passa: dades inventades |
| IX. En Jordi decideix | Passa: res al projecte real |

### Requisits i tests

| Requisit | Test |
|---|---|
| FR-002, FR-003, FR-005, FR-006, FR-007, FR-010, FR-011 | `tests/mapa.test.js`, càlculs |
| FR-015, FR-016, FR-017 | `tests/mapa.test.js`, amb un `fetch` simulat |
| FR-001, FR-004, FR-008, FR-014, FR-018 | `tests/mapa.test.js`, lectura del codi, com a `inici.test.js` |
| FR-009, FR-012, FR-013 | `tests/bd/posicio.test.js` |

El comportament de tocar el mapa i tornar enrere també es comprova a mà ([quickstart.md](./quickstart.md)).

## Project Structure

### Documentation (this feature)

```text
specs/006-mapa-llocs/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── tasks.md                     # /speckit-tasks
└── checklists/requirements.md
```

No hi ha `contracts/`: l'app no exposa cap interfície a tercers.

### Source Code (repository root)

```text
src/
├── App.jsx                      # recorda el mode (fotos o mapa) i la zona
├── api.js                       # posaPosicio; carregaFitxa llegeix lat i lon de les fotos
├── mapa.js                      # NOU: càlculs i cerca per nom, sense React ni Leaflet
├── estils.css
└── pantalles/
    ├── llencMapa.js             # NOU: carrega Leaflet, crea el mapa i avisa si falla
    ├── Mapa.jsx                 # NOU: els llocs al mapa i «Altres llocs»
    ├── PosaPosicio.jsx          # NOU: tocar, buscar, confirmar, corregir i treure
    ├── Tipus.jsx                # selector «Fotos / Mapa», només per a llocs
    └── Fitxa.jsx                # secció «Al mapa», només per a llocs
tests/mapa.test.js, tests/bd/posicio.test.js     # NOUS
.env.example, .github/workflows/publica.yml      # adreces dels serveis, opcionals
package.json, README.md
```

**Structure Decision**: es manté l'estructura actual: càlculs a `src/`, pantalles a `src/pantalles/`.

## Ordre

1. Dades i càlculs.
2. Posar la posició tocant el mapa (història 1).
3. Mirar el mapa (història 2).
4. Proposta de les fotos (història 3).
5. Cerca per nom (història 4).

Cada pas es pot provar sol.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Dependència: Leaflet | Arrossegar, acostar, encaixar les imatges del mapa i posar-hi fotos | Un mapa incrustat no deixa posar-hi fotos ni triar un punt; fer-ho a mà és molt més codi. `react-leaflet` i una extensió per agrupar serien dues dependències més |
