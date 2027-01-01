# Feature Specification: Eliminar per sempre una foto amagada

**Feature Branch**: `eliminar-amagades`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "A «Amagades», eliminar per sempre una foto amagada, amb confirmació"

## Context

Una foto que ha sortit alguna vegada en un element només es pot amagar. Això protegeix els records,
però deixa sense sortida dos casos reals: una foto assignada per error i una foto que algú demana que
no hi sigui. El principi VI (constitució 2.0.0) permet eliminar-les en dos passos: primer s'amaguen i
després s'eliminen.

Substitueix dos punts de les especificacions anteriors: la 001 (FR-006 i FR-007), que no deixava
eliminar mai una foto que hagués sortit en un element, i la 002 (FR-007), que a «Amagades» només
deixava tornar-les a mostrar.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Eliminar de debò una foto amagada (Priority: P1)

Un familiar té a «Amagades» una foto que no hi ha de ser. La tria, demana eliminar-la per sempre,
llegeix l'avís i ho confirma. La foto i la seva imatge desapareixen del tot.

**Why this priority**: és tota la funció.

**Independent Test**: posar una foto a un element, amagar-la, eliminar-la des d'«Amagades» i
comprovar que no és enlloc, que la imatge ja no existeix i que l'element continua igual.

**Acceptance Scenarios**:

1. **Given** una foto amagada que surt en un element, **When** s'elimina i es confirma, **Then**
   desapareix d'«Amagades», ja no es pot recuperar i la seva imatge ja no existeix.
2. **Given** diverses fotos amagades, **When** se'n trien unes quantes i s'eliminen, **Then**
   desapareixen totes les triades i la resta es queden.
3. **Given** un element amb una foto amagada i una de visible, **When** s'elimina l'amagada, **Then**
   l'element, la foto visible, les notes i les connexions no canvien.

---

### User Story 2 - No perdre cap record per error (Priority: P1)

Eliminar no té marxa enrere. L'app ho fa difícil de fer sense voler, i només ho permet amb fotos que
ja estan amagades.

**Why this priority**: sense això, la història 1 posaria en perill els records de la família.

**Independent Test**: demanar eliminar i dir que no; i intentar eliminar, per qualsevol via, una foto
visible que surt en un element. En tots dos casos, no es perd res.

**Acceptance Scenarios**:

1. **Given** fotos amagades triades, **When** es demana eliminar-les, **Then** l'avís diu quantes
   són, que no es podran recuperar i els noms dels elements on tornarien a sortir.
2. **Given** l'avís obert, **When** es diu que no, **Then** no s'elimina res i la tria es manté.
3. **Given** una foto visible que ha sortit en algun element, **When** se'n demana l'eliminació per
   qualsevol via, **Then** es rebutja i la foto es conserva sencera.
4. **Given** una petició que barreja una foto amagada i una de visible que ha sortit en un element,
   **When** es demana eliminar-les, **Then** es rebutja tota i no se n'elimina cap.

### Edge Cases

- Una altra persona torna a mostrar la foto just abans que s'elimini: la foto es conserva i es diu.
- Una altra persona ja l'ha eliminat: no passa res més i la llista s'actualitza.
- La foto amagada no surt en cap element: l'avís no en diu cap.
- La foto s'elimina, però la imatge no es pot esborrar (per exemple, es talla la connexió): es diu
  clarament i es pot tornar a provar; no es dona mai per eliminada una imatge que encara existeix.
- Era l'última amagada: «Amagades» queda buit, amb el text de sempre.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Amb fotos amagades triades, «Amagades» HA D'oferir «Elimina per sempre», a més de
  tornar-les a mostrar, que continua sent la primera acció i al mateix lloc.
- **FR-002**: Eliminar per sempre HA DE demanar una confirmació que digui quantes fotos són, que no
  es podran recuperar i, si n'hi ha, els elements on tornarien a sortir.
- **FR-003**: Sense confirmació, NO S'HA D'eliminar res, i la tria S'HA DE mantenir.
- **FR-004**: En confirmar-ho, la foto, la imatge gran, la miniatura i el rastre d'on sortia HAN DE
  desaparèixer del tot.
- **FR-005**: joO HA DE permetre eliminar una foto només si no ha sortit mai a cap element o si està
  amagada en aquell moment, i HA DE rebutjar sencera qualsevol petició que n'inclogui una altra,
  encara que no vingui de l'app.
- **FR-006**: La imatge d'una foto que no s'ha eliminat NO S'HA DE poder esborrar per cap via.
- **FR-007**: Eliminar una foto NO HA DE canviar cap element, nota, pendent ni connexió, ni cap altra
  foto.
- **FR-008**: Només els membres d'un joO HAN DE poder eliminar-ne les fotos.
- **FR-009**: Si alguna cosa no s'ha pogut eliminar del tot, joO HA DE dir-ho i permetre tornar-ho a
  provar. Mentre elimina, i mentre quedi alguna imatge per esborrar, HA D'advertir de no tancar joO,
  i el navegador HA DE demanar confirmació si es vol tancar. Canviar de pantalla dins de joO no ho
  perd.
- **FR-010**: Fora d'«Amagades», res no canvia: la fitxa no elimina fotos, i «Fotos» només elimina
  directament les que no han sortit mai a cap element.

### Key Entities

- **Foto**: imatge del joO, visible o amagada. Un cop eliminada, no en queda res.
- **Aparició**: el fet que una foto surti, o hagi sortit, en un element. Si la foto s'elimina,
  desapareix amb ella.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un membre elimina del tot una foto d'un element en menys d'un minut, sense ajuda.
- **SC-002**: Després d'eliminar-la, el 100% de les imatges de la foto han deixat d'existir, o l'app
  ha avisat que no ha pogut.
- **SC-003**: Cap foto visible que hagi sortit en un element es pot eliminar, per cap via.
- **SC-004**: Eliminar una foto que surt en un element demana com a mínim dues confirmacions: una per
  amagar-la i una altra per eliminar-la.

## Assumptions

- Qualsevol membre pot eliminar una foto amagada, igual que la pot amagar. L'app no distingeix rols i
  no es limita als referents.
- No hi ha cap termini: es pot eliminar tot seguit d'amagar-la, i les amagades no s'eliminen mai
  soles.
- No es guarda qui ha eliminat una foto ni quan.
- Si tot i l'advertiment es tanca joO abans d'acabar, o el mòbil el tanca sol, la imatge pot quedar
  desada fora de l'app. S'ha d'esborrar des del servei; no es recorda en cap avís permanent.
- Les fotos que algú ja hagi descarregat, o les còpies de seguretat del servei, queden fora d'abast.
- Fora d'abast: eliminar per sempre elements, notes, pendents o connexions.
- Cal canviar una regla de la base de dades. En Jordi decideix quan s'aplica al projecte real, i ha
  de ser abans de publicar l'app nova.
