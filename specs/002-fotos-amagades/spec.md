# Feature Specification: Veure les fotos amagades i tornar-les a mostrar

**Feature Branch**: `fotos-amagades`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "A «Fotos», un filtre «Amagades» per veure les fotos amagades i tornar-les a mostrar"

## Context

Una foto que ha sortit en un element no es pot eliminar, només amagar. Però un cop amagada no surt
enlloc de l'app: qui s'equivoca no la pot recuperar sense algú que entri a la base de dades, i allà
no es veu quina foto és. El principi VI diu que els records s'amaguen i es poden recuperar; amb
aquest canvi, ho pot fer qualsevol membre.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Recuperar una foto amagada (Priority: P1)

Un familiar ha amagat una foto que no volia amagar. A «Fotos» tria «Amagades», la reconeix, la tria
i la torna a mostrar. La foto torna a ser on era.

**Why this priority**: és tota la funció; sense això, amagar una foto no té marxa enrere a l'app.

**Independent Test**: amagar una foto que surt en un element, trobar-la a «Amagades», tornar-la a
mostrar i comprovar que torna a sortir a «Fotos» i a l'element.

**Acceptance Scenarios**:

1. **Given** fotos amagades i fotos visibles, **When** es tria «Amagades», **Then** es veuen totes
   les amagades i cap de les visibles, les més noves primer.
2. **Given** una foto que es va amagar quan sortia en un element, **When** es torna a mostrar,
   **Then** desapareix d'«Amagades» i torna a sortir a «Fotos» i en aquell element.
3. **Given** una foto amagada sense cap element, **When** es torna a mostrar, **Then** surt a
   «Fotos», entre les que encara no tenen element.
4. **Given** diverses fotos amagades, **When** se'n trien unes quantes i es tornen a mostrar,
   **Then** tornen totes les triades i la resta continuen amagades.

---

### User Story 2 - Saber on tornarà i on és el que s'amaga (Priority: P2)

Abans de tornar a mostrar una foto, el familiar veu en quins elements tornarà a sortir. I quan n'amaga
una, l'app li diu on la podrà trobar.

**Why this priority**: una foto es pot haver amagat perquè és delicada. Tornar-la a mostrar la posa
una altra vegada en una vista que es mira amb la protagonista; cal saber-ho abans.

**Independent Test**: amagar una foto que surt en un element, llegir l'avís, i comprovar que a
«Amagades» hi diu el nom d'aquell element.

**Acceptance Scenarios**:

1. **Given** una foto amagada que tornaria a sortir en un element, **When** es mira a «Amagades»,
   **Then** porta el nom d'aquell element.
2. **Given** una foto visible, **When** es demana amagar-la, **Then** l'avís diu que no s'esborra i
   que es trobarà a «Amagades».

### Edge Cases

- No hi ha cap foto amagada: el filtre hi és igualment, al mateix lloc, i ho diu.
- La foto s'havia tret d'un element abans d'amagar-la: no hi torna.
- L'element on sortia s'ha eliminat: la foto torna a «Fotos», però no hi surt cap nom ni l'element.
- Hi ha fotos triades i es canvia de filtre: la tria es buida, per no barrejar visibles i amagades.
- Una altra persona ja l'ha tornat a mostrar: el resultat és el mateix, sense error.
- No es pot completar l'acció (per exemple, sense connexió): es diu, i la foto continua amagada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: «Fotos» HA DE tenir un tercer filtre, «Amagades», després dels dos que ja hi ha, sempre
  al mateix lloc i amb el nombre de fotos amagades, encara que sigui zero.
- **FR-002**: «Amagades» HA DE mostrar totes les fotos amagades del joO i cap de les visibles, les més
  noves primer.
- **FR-003**: Les fotos amagades NO HAN DE sortir en cap altre filtre, ni a cap altra pantalla.
- **FR-004**: «Fotos» NO S'HA D'obrir mai amb el filtre «Amagades» triat.
- **FR-005**: S'HA DE poder triar una o més fotos amagades i tornar-les a mostrar amb una sola acció,
  sense confirmació, perquè es poden tornar a amagar.
- **FR-006**: Una foto que es torna a mostrar HA DE sortir a «Fotos» i als elements on sortia quan es
  va amagar, si encara es veuen, en el mateix ordre.
- **FR-007**: Amb fotos amagades triades, l'única acció sobre les fotos HA DE ser tornar-les a
  mostrar: ni eliminar-les, ni dir de què són, ni amagar-les.
- **FR-008**: Cada foto amagada HA DE portar el nom dels elements on tornarà a sortir.
- **FR-009**: L'avís d'amagar fotos HA DE dir que no s'esborren i que es trobaran a «Amagades».
- **FR-010**: En canviar de filtre, la tria S'HA DE buidar.

### Key Entities

- **Foto**: imatge del joO. Pot estar visible o amagada; amagar-la no canvia en quins elements surt.
- **Aparició**: el fet que una foto surti en un element. Si s'ha tret, no torna en tornar a mostrar
  la foto.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Qualsevol membre recupera una foto amagada en menys de 30 segons, sense ajuda i sense
  sortir de l'app.
- **SC-002**: El 100% de les fotos amagades es troben a «Amagades».
- **SC-003**: El 100% de les fotos que es tornen a mostrar surten als mateixos elements visibles on
  sortien quan es van amagar.
- **SC-004**: Cap foto amagada surt en una pantalla que es miri amb la protagonista.

## Assumptions

- «Fotos» és una pantalla de gestió (principi V): no es mira amb la protagonista. Per això hi poden
  sortir les amagades, però només si es demanen.
- Qualsevol membre pot veure i tornar a mostrar les fotos amagades, igual que ara les pot amagar.
- També hi surten les fotos amagades abans d'aquest canvi.
- No es mostra qui va amagar una foto, ni quan ni per què: avui no es guarda.
- Fora d'abast: recuperar elements, notes, pendents o connexions amagats, i eliminar fotos des
  d'«Amagades». Una foto que no ha sortit mai en un element es pot eliminar després de tornar-la a
  mostrar.
