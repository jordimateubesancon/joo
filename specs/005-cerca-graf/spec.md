# Feature Specification: Inici en pètals i cerca dins del graf

**Feature Branch**: `cerca-graf`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Els tipus de l'Inici en forma de pètals, i que el cercador es mantingui al graf i hi deixi només el que té relació amb el que es busca"

## Context

Substitueix de la 004 la disposició en dues files (FR-001) i el cercador que obria la llista (FR-005).
El graf de persones conserva els llocs fixos: allà el lloc explica la família.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Buscar sense sortir del graf (Priority: P1)

Surt una excursió a la conversa. S'escriu un tros del nom i al graf només queden l'excursió i el que
hi està connectat: qui hi era, on va ser. En esborrar el text, torna tot.

**Independent Test**: buscar un moment connectat amb dues persones i un lloc, a l'Inici i al graf.

**Acceptance Scenarios**:

1. **Given** l'Inici, **When** s'escriu «neva», **Then** només queden els grups amb alguna cosa que
   hi tingui relació, i cada número compta només això.
2. **Given** una cerca a l'Inici, **When** es toca un grup, **Then** la cerca continua i s'hi troba
   el que deia el número.
3. **Given** el graf, **When** es busca una cosa que no és al voltant del centre, **Then** surt a dalt.
4. **Given** una cerca al graf, **When** es toca un element, **Then** passa al centre i la cerca
   s'esborra, perquè se'n vegi tot el voltant.

---

### User Story 2 - L'Inici en pètals (Priority: P2)

Els sis tipus envolten la protagonista, repartits en cercle.

**Independent Test**: obrir l'Inici en un mòbil petit, un de normal i un ordinador.

### Edge Cases

- No hi ha res amb aquell text: es diu, i es pot crear amb el nom posat.
- El que té «No surt al graf» no surt mai en aquesta cerca; es troba a «Tot».
- Una persona sense connectar sí que es troba buscant-la.
- Un text molt curt troba massa coses: surten les primeres i es diu quantes en falten.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Els sis tipus HAN D'envoltar la protagonista, separats per angles iguals, sense tapar-se
  ni sortir de la pantalla, i cadascun al mateix costat que fins ara.
- **FR-002**: L'Inici, el graf i la pantalla d'un tipus HAN DE tenir el cercador a dalt, i el text
  S'HA DE conservar en passar de l'un a l'altre.
- **FR-003**: Amb text, NOMÉS HAN DE sortir els elements amb aquell nom (o com l'anomena ella) i els
  que hi estan connectats directament. No compten accents, majúscules ni espais.
- **FR-004**: Els que queden HAN DE conservar el lloc entre ells. Sense text, torna tot.
- **FR-005**: Al graf, el que s'ha trobat i no era al voltant del centre HA DE sortir a dalt, primer
  el que porta el nom buscat; com a màxim dotze, dient quants en falten.
- **FR-006**: A l'Inici, un grup sense res relacionat NO HA DE sortir, i el número HA DE comptar
  només el que hi té relació.
- **FR-007**: Si cap element porta aquell nom, joO HA D'oferir crear-lo amb el nom posat.
- **FR-008**: La llista de tots els elements HA DE continuar accessible des de l'Inici, a «Tot».
- **FR-009**: El graf de persones, sense cerca, NO HA DE canviar.
- **FR-010**: Amb text, el cercador HA DE tenir un botó «x» que l'esborri d'un toc.

## Success Criteria *(mandatory)*

- **SC-001**: Des de l'Inici, es veu amb què té relació una cosa només escrivint-ne el nom.
- **SC-002**: El número de cada grup coincideix amb el que s'hi troba, també amb una cerca.

## Assumptions

- «Connectats» inclou el que es dedueix de la família (germans, avis, néts), com al graf.
- No es busca dins de les notes.
- No canvia cap dada. No cal cap migració.
