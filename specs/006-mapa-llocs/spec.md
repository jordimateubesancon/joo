# Feature Specification: Mapa dels llocs

**Feature Branch**: `mapa-llocs`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Veure en un mapa els elements «Lloc» i posar-los la posició (latitud i longitud)"

## Context

La pantalla «Llocs» ensenya avui els llocs amb la foto gran i el nom. Aquesta funció hi afegeix una
segona manera de mirar-los, en un mapa, i permet dir on és cada lloc des d'«Edita». La cerca és la
de la 005, sense regles noves.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dir on és un lloc tocant el mapa (Priority: P1)

A «Edita» d'un lloc, qui acompanya obre el mapa, s'hi acosta i toca on és «la casa del riu». Si
s'equivoca, ho corregeix; si no n'està segur, ho treu.

**Why this priority**: sense cap posició, el mapa és buit. Aquesta manera serveix per a qualsevol lloc.

**Independent Test**: posar, corregir i treure la posició d'un lloc, i comprovar-ho en tornar-hi.

**Acceptance Scenarios**:

1. **Given** un lloc sense posició, **When** es toca un punt del mapa i es confirma, **Then** el lloc
   queda en aquell punt.
2. **Given** un lloc amb posició, **When** se'n toca un altre punt i es confirma, **Then** hi queda
   només la nova.
3. **Given** un punt tocat i no confirmat, **When** es cancel·la, **Then** la posició no canvia.
4. **Given** un lloc amb posició, **When** es treu, **Then** torna a ser un lloc sense posició i
   conserva el nom, les fotos, les connexions i les notes.
5. **Given** un nom a mig escriure a «Edita», **When** es posa la posició, **Then** el que s'escrivia
   no es perd.

---

### User Story 2 - Mirar els llocs en un mapa (Priority: P1)

Parlant d'unes vacances, des de «Llocs» es tria «Mapa». Hi surten «la casa del riu» i «la platja de
les barques», cadascun amb la seva foto. Es toca la platja, se'n miren les fotos i, en tornar
enrere, el mapa és com s'havia deixat.

**Why this priority**: és el motiu de la funció; veure on han passat les coses fa parlar.

**Independent Test**: amb tres llocs amb posició, obrir el mapa, entrar en un i tornar.

**Acceptance Scenarios**:

1. **Given** la pantalla «Llocs», **When** es tria «Mapa», **Then** es veuen tots els llocs amb
   posició, cadascun amb la foto principal i el nom com l'anomena ella.
2. **Given** el mapa, **When** es toca un lloc, **Then** se n'obre la vista.
3. **Given** un lloc obert des del mapa, **When** es torna enrere, **Then** surt el mapa amb la
   mateixa zona, el mateix apropament i la mateixa cerca.
4. **Given** un lloc amb «No surt al graf» i amb posició, **When** s'obre el mapa, **Then** no hi surt.
5. **Given** el mapa, **When** es busca «neva» i una excursió amb aquest nom està connectada amb un
   lloc, **Then** al mapa només queda aquest lloc.

---

### User Story 3 - Confirmar la posició que diuen les fotos (Priority: P2)

Les fotos de «la platja de les barques» porten la posició on es van fer. A «Edita», joO ensenya el
punt al mapa i qui acompanya el confirma amb un toc.

**Why this priority**: estalvia feina, però només serveix per a fotos que porten posició.

**Independent Test**: un lloc amb fotos amb posició, un altre sense, i un amb fotos de dos indrets.

**Acceptance Scenarios**:

1. **Given** un lloc sense posició amb fotos que en porten, **When** s'obre «Edita», **Then** joO
   proposa un punt i diu que surt de les fotos.
2. **Given** una proposta, **When** ningú la confirma, **Then** el lloc continua sense posició i no
   surt al mapa.
3. **Given** un lloc amb cap foto amb posició, **When** s'obre «Edita», **Then** no hi ha cap proposta
   ni cap avís.
4. **Given** quatre fotos fetes al mateix indret i una feta lluny, **When** joO proposa un punt,
   **Then** és a l'indret de les quatre.

---

### User Story 4 - Buscar el lloc pel nom (Priority: P3)

Per a «la casa del riu», qui acompanya escriu el nom del poble, prem «Busca» i tria un dels resultats.
Després pot afinar el punt tocant el mapa.

**Why this priority**: és una drecera per no haver de buscar la zona a mà; sense, es pot fer igualment.

**Independent Test**: buscar un poble, triar-ne un resultat i confirmar-lo; repetir-ho sense connexió.

**Acceptance Scenarios**:

1. **Given** un nom escrit, **When** es prem «Busca», **Then** surten els resultats amb prou detall
   per distingir dos pobles que es diuen igual.
2. **Given** els resultats, **When** se'n tria un, **Then** el mapa hi va i marca el punt, que encara
   s'ha de confirmar.
3. **Given** un nom a mig escriure, **When** no s'ha premut «Busca», **Then** no s'envia res enlloc.
4. **Given** una cerca sense resultats o que falla, **When** acaba, **Then** es diu, i es pot
   continuar tocant el mapa.

### Edge Cases

- Cap lloc té posició: «Mapa» es pot triar igualment; surt un mapa general i, a sota, tots els llocs.
- Un sol lloc amb posició: el mapa s'hi centra sense acostar-s'hi tant que no es vegi on és.
- Dos llocs molt junts o al mateix punt: s'ha de poder arribar a cadascun.
- Un lloc sense foto: surt amb la icona de lloc, com a la resta de joO.
- Un lloc amb posició que passa a ser d'un altre tipus: deixa de sortir al mapa; si torna a ser un
  lloc, conserva la posició.
- Una foto d'una foto de paper porta la posició d'on s'ha tornat a fotografiar: per això la proposta
  es veu al mapa abans de confirmar-la.
- Sense connexió, o si les imatges del mapa no arriben: es diu amb una frase tranquil·la i els llocs
  es continuen podent mirar en fotos.

## Requirements *(mandatory)*

### Functional Requirements

**Mirar el mapa**

- **FR-001**: La pantalla «Llocs» HA DE deixar triar entre «Fotos» i «Mapa», sempre al mateix lloc.
  Des de l'Inici s'obre en fotos. L'Inici i les pantalles dels altres tipus NO HAN DE canviar.
- **FR-002**: El mapa HA D'ensenyar tots els llocs amb posició, menys els que tenen «No surt al graf»,
  i en obrir-se els HA D'encabir tots.
- **FR-003**: Cada lloc HA DE sortir al mapa amb la foto principal i el nom com l'anomena ella; si no
  n'hi ha, amb el nom.
- **FR-004**: Tocar un lloc al mapa N'HA D'obrir la vista, i tornar enrere HA DE portar al mapa amb la
  mateixa zona, apropament i cerca.
- **FR-005**: Quan dos llocs o més se sobreposen, S'HA DE poder arribar a cadascun.
- **FR-006**: El cercador HA DE filtrar el mapa amb les mateixes regles que «Llocs» en fotos.
- **FR-007**: Al mapa, els llocs sense posició HAN DE sortir a sota, a «Altres llocs», amb la foto i
  el nom, i es poden obrir. NO HI HA D'HAVER cap avís, símbol d'error, recompte ni petició de
  completar-los. El cercador també els filtra. Si no n'hi ha cap, l'apartat no surt.

**Posar la posició**

- **FR-008**: La posició NOMÉS S'HA DE poder posar, corregir i treure a «Edita», i només en els llocs.
- **FR-009**: S'HA DE poder posar tocant el mapa, buscant un nom o acceptant la proposta de les fotos.
  En tots tres casos el punt es veu al mapa i cal confirmar-lo; fins llavors, res no canvia.
- **FR-010**: Si un lloc no té posició i alguna de les seves fotos en porta, joO HA DE proposar un
  punt de l'indret on se'n van fer més, i dir que surt de les fotos. Les fotos amagades no compten.
- **FR-011**: La proposta NO S'HA DE desar mai sola ni sortir fora d'«Edita». Un lloc amb posició no
  en rep cap.
- **FR-012**: Treure la posició NO HA DE canviar cap altra dada del lloc ni de les fotos.
- **FR-013**: Posar, corregir o treure la posició NO HA DE fer perdre el que s'estigui escrivint a
  «Edita», i desar les altres dades NO HA DE fer perdre la posició.
- **FR-014**: Cap pantalla HA D'obligar a posar la posició per crear o desar un lloc.

**Serveis externs**

- **FR-015**: La cerca per nom NOMÉS S'HA DE fer en prémer «Busca», i NOMÉS HA D'enviar el text escrit
  en aquell camp. Aquest camp surt buit: el nom del lloc no s'hi posa sol.
- **FR-016**: Als serveis externs NO S'HI HA D'enviar cap foto, nom d'element, nota ni posició desada.
  El servei del mapa només rep quina zona s'està mirant.
- **FR-017**: Si un servei extern falla, joO HA DE continuar funcionant i dir-ho sense codis ni
  detalls tècnics.
- **FR-018**: El mapa i els resultats HAN DE citar l'origen de les dades, com demanin els serveis.

### Key Entities

- **Lloc**: un element que ja existeix. Guanya una posició opcional (latitud i longitud): en té una o
  cap.
- **Foto**: pot portar la posició on es va fer. Només serveix per proposar; no canvia.

## Success Criteria *(mandatory)*

- **SC-001**: Des de l'Inici, el mapa s'obre amb dos tocs.
- **SC-002**: Amb una proposta de les fotos, la posició queda posada amb un sol toc des d'«Edita».
- **SC-003**: Qui sap on és un lloc li posa la posició en menys d'un minut, amb un mòbil.
- **SC-004**: Tots els llocs que surten en fotos també es troben al mapa o a «Altres llocs», amb
  cerca i sense.
- **SC-005**: Cap text de les pantalles que es miren amb ella diu que falti res.

## Assumptions

- La posició és un punt, també per a una vall o una comarca: es posa on sembli millor.
- No es desa d'on ha sortit la posició ni qui l'ha posada.
- Qualsevol membre que pot editar un lloc en pot posar la posició.
- Les posicions de les fotos són les que joO ja llegeix en pujar-les. Alguns mòbils les treuen abans
  que arribin a joO: aquestes fotos no generen cap proposta.
- S'accepta que els serveis externs sàpiguen quina zona es mira i quin text es busca.

## Out of Scope

- Moments, persones o fotos al mapa; rutes i distàncies.
- El mapa sense connexió.
- Posar la posició de molts llocs alhora.
