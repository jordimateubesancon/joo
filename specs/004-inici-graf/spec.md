# Feature Specification: Inici per mirar i triar

**Feature Branch**: `inici-graf`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Una pàgina d'inici tipus graf, que mostri els diferents tipus d'elements, amb un comptador de cada tipus"

## Context

L'Inici d'ara (cercador, filtres, llista i botons de gestió) serveix per treballar, no per començar
una conversa. El nou es mira amb la protagonista: ella al centre i, al voltant, què hi ha a joO.
La llista d'ara es conserva darrere del cercador.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Triar per on començar (Priority: P1)

En obrir joO es veu la protagonista al centre i sis grups amb fotos: Persones, Animals, Etapes,
Llocs, Moments i Sabers. Cadascun diu quants n'hi ha. Se'n toca un i es veu què hi ha.

**Independent Test**: obrir joO, tocar cada grup i comprovar que s'hi troba el que diu el número.

**Acceptance Scenarios**:

1. **Given** un joO amb contingut, **When** s'obre, **Then** surten la protagonista i els sis grups.
2. **Given** l'Inici, **When** es toca «Persones», **Then** s'obre el graf, amb la protagonista al centre.
3. **Given** l'Inici, **When** es toca un altre grup, **Then** surten els seus elements amb la foto gran;
   tocar-ne un n'obre la vista, i tornar enrere porta al mateix grup.

---

### User Story 2 - Buscar una cosa concreta (Priority: P1)

Algú pregunta per una recepta. Es busca i, si no hi és, es crea al moment.

**Independent Test**: des de l'Inici, buscar un nom que no existeix i crear-lo.

**Acceptance Scenarios**:

1. **Given** l'Inici, **When** es toca el cercador, **Then** s'obre la llista a punt d'escriure-hi.
2. **Given** una cerca sense resultats, **When** es tria crear-lo, **Then** proposa el nom buscat.
3. **Given** un grup obert, **When** es toca «+ Nou», **Then** proposa aquell tipus.

### Edge Cases

- Un grup buit surt al seu lloc, amb la icona i sense cap «0».
- Un element sense foto surt amb la icona del seu tipus.
- Un element amb «No surt al graf» no surt ni compta; es continua trobant amb el cercador.
- Una persona sense cap connexió que porti a la protagonista no és al graf: no compta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: L'Inici HA DE mostrar la protagonista al centre i els sis tipus al voltant, sempre al
  mateix lloc, encara que n'hi hagi de buits.
- **FR-002**: Cada tipus HA DE mostrar fotos dels seus elements, el nom i, més petit, quants n'hi ha.
  Si no n'hi ha cap, NO HA DE mostrar cap número.
- **FR-003**: El número HA DE comptar només el que es pot trobar tocant el grup.
- **FR-004**: «Persones» HA D'obrir el graf; la resta, els seus elements amb foto gran i el nom com
  l'anomena ella. Les etapes, per ordre de vida.
- **FR-005**: El cercador HA DE ser sempre visible a l'Inici i obrir la llista, amb els filtres d'abans.
- **FR-006**: «+ Nou», «Fotos» i «Pendents» HAN DE continuar accessibles des de l'Inici, sota els
  grups i discrets. El nombre de pendents NO HI HA DE sortir.
- **FR-007**: En tornar d'un element, s'HA DE tornar a la pantalla d'on es venia.
- **FR-008**: El tipus «Fet» s'HA D'anomenar «Moment» («Moments») a tot l'app.

## Success Criteria *(mandatory)*

- **SC-001**: Des de l'Inici, s'arriba a qualsevol element que no sigui una persona amb dos tocs.
- **SC-002**: El número de cada grup coincideix sempre amb el que s'hi troba.

## Assumptions

- «Sabers» conserva el nom; es revisarà quan es provi amb la protagonista.
- Les dades no canvien: a la base, el tipus continua sent `fet`. No cal cap migració.
