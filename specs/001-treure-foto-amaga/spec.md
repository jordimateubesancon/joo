# Feature Specification: Treure una foto de la fitxa no l'esborra, l'amaga

**Feature Branch**: `especificacions`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Treure una foto de la fitxa no l'esborra, l'amaga"

## Context

Avui, qui edita un element pot eliminar per sempre una foto que només surt allà. A més, una foto
que s'ha tret d'un element es pot eliminar després des de «Fotos», com si no hagués estat mai un
record. Això contradiu el principi VI de la constitució: els records no s'esborren, s'amaguen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Treure una foto d'un element sense perdre-la (Priority: P1)

Un familiar edita un element i hi veu una foto que no hi pertoca. La treu. La foto deixa de sortir
en aquell element, però es queda a «Fotos», d'on la pot posar a l'element que toca.

**Why this priority**: és on avui es pot perdre un record per sempre amb un sol gest.

**Independent Test**: treure d'un element una foto que només surt allà i comprovar que ja no hi
surt, que és a «Fotos» i que es pot tornar a afegir a un element.

**Acceptance Scenarios**:

1. **Given** una foto que només surt en un element, **When** es treu des de l'edició d'aquest
   element, **Then** deixa de sortir-hi i surt a «Fotos», entre les que encara no tenen element.
2. **Given** una foto que surt en dos elements, **When** es treu d'un, **Then** continua sortint a
   l'altre i a «Fotos».
3. **Given** un element amb fotos, **When** s'edita i se'n trien algunes, **Then** es poden treure
   d'aquí, però no hi ha cap acció per eliminar-les.
4. **Given** una foto treta d'un element, **When** s'hi torna a afegir des de «Fotos», **Then** hi
   torna a sortir, una sola vegada.

---

### User Story 2 - Eliminar només les fotos pujades per error (Priority: P2)

Un familiar puja fotos a «Fotos» i se n'hi cola una per error. Com que no ha sortit mai a cap
element, la pot eliminar de debò. Les que han format part d'algun element, només les pot amagar.

**Why this priority**: sense això, una foto treta d'un element (història 1) encara es podria
esborrar des de «Fotos».

**Independent Test**: a «Fotos», triar una foto acabada de pujar i una altra que s'ha tret d'un
element, i comprovar quina acció s'ofereix per a cadascuna.

**Acceptance Scenarios**:

1. **Given** una foto que no ha sortit mai a cap element, **When** es tria a «Fotos», **Then** es
   pot eliminar, amb una confirmació que avisa que no es podrà recuperar.
2. **Given** una foto que havia sortit en un element i ja no hi surt, **When** es tria a «Fotos»,
   **Then** es pot amagar, però no eliminar.
3. **Given** una tria que barreja fotos dels dos casos, **When** es miren les accions, **Then** es
   poden amagar totes, però no eliminar.
4. **Given** una foto que ha sortit en algun element, **When** se'n demana l'eliminació per
   qualsevol via, **Then** es rebutja i la foto es conserva.

### Edge Cases

- La foto treta era la principal: la següent de l'element passa a ser-ho.
- Es treuen totes les fotos: l'element es queda sense fotos i continua existint.
- L'únic element on sortia la foto s'ha eliminat: la foto compta com que hi ha sortit; només es
  pot amagar.
- Es demana eliminar diverses fotos i una ha sortit en un element: no se n'elimina cap.
- Algú afegeix la foto a un element mentre una altra persona la vol eliminar: es conserva.
- No es pot completar l'acció (per exemple, sense connexió): es diu, i la foto es conserva.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Treure una foto d'un element HA DE fer que deixi de sortir en aquell element i prou:
  la foto i la resta d'elements on surt no canvien.
- **FR-002**: Una foto treta d'un element HA DE continuar sortint a «Fotos».
- **FR-003**: L'edició d'un element NO HA D'oferir cap acció per eliminar fotos.
- **FR-004**: Una foto treta d'un element S'HA DE poder tornar a afegir a qualsevol element.
- **FR-005**: joO HA DE conservar constància que una foto ha sortit en un element, encara que se
  n'hagi tret o que l'element ja no es vegi.
- **FR-006**: «Fotos» HA D'oferir eliminar només si cap de les fotos triades no ha sortit mai a cap
  element; si no, HA D'oferir amagar-les.
- **FR-007**: joO HA DE rebutjar sencera qualsevol petició d'eliminar que inclogui una foto que
  hagi sortit en algun element, encara que no vingui de la pantalla «Fotos».
- **FR-008**: Eliminar una foto HA DE demanar confirmació i avisar que no es podrà recuperar.

### Key Entities

- **Foto**: imatge del joO. Pot sortir en cap, un o diversos elements. Pot estar amagada.
- **Aparició**: el fet que una foto surti en un element. En treure la foto, l'aparició s'amaga,
  no s'esborra; per això se sap si la foto ha sortit mai en algun element.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de les fotos tretes d'un element es continuen trobant a «Fotos».
- **SC-002**: Cap foto que hagi sortit mai en un element es pot eliminar des de l'app.
- **SC-003**: Una foto treta per error es torna a posar al seu element en menys de 30 segons.
- **SC-004**: Una foto pujada per error a «Fotos» es continua podent eliminar en menys de 15 segons.

## Assumptions

- «L'amaga» vol dir que la foto s'amaga d'aquell element, no de tot joO: es queda a «Fotos».
- Una foto pujada directament a un element compta com que hi ha sortit, encara que fos per error:
  es pot treure i amagar, però no eliminar.
- Amagar una foto des de «Fotos» continua funcionant com ara.
- Les fotos eliminades abans d'aquest canvi no es poden recuperar.
- Fora d'abast: una pantalla per veure o recuperar fotos amagades. De moment es recuperen des de la
  base de dades.
- El README s'actualitza amb la regla nova quan el canvi estigui fet.
