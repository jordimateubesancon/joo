# Constitució de joO

## Principis

### I. Simplicitat
Sempre es tria l'opció més simple que compleix el requisit. Tota complexitat (una dependència, una
taula, una abstracció, una pantalla nova) HA DE portar la justificació escrita al costat, amb
l'alternativa més simple que s'ha descartat i per què.

### II. Mai un examen
L'app NO HA DE preguntar mai «te'n recordes?» ni res que posi a prova la memòria. NO HI HA D'HAVER
puntuacions, encerts, errors ni mesures de progrés de la protagonista. Anotar què ha explicat o
reconegut ella no és puntuar-la.

Per què: una pregunta que no es pot respondre fa mal; joO és per passar una estona junts.

### III. Suporta la conversa, no la dirigeix
joO NO HA DE proposar guions ni marcar el ritme: segueix el que surt a la conversa. Buscar i anotar
HAN DE costar segons. El que es pugui completar més tard no pot ser obligatori en el moment
d'anotar. El que ella no ha reconegut es conserva, però joO no ho torna a proposar.

### IV. Sensorial i constant
Les fotos i la resta d'estímuls sensorials van abans que el text. Cada cosa HA DE sortir sempre al
mateix lloc: cap canvi pot moure un element de la interfície sense una justificació escrita.

Per què: la constància permet orientar-se sense haver de tornar a aprendre la pantalla.

### V. Una sola pantalla compartida
La protagonista i qui l'acompanya miren la mateixa pantalla. El que ella no ha de veure NOMÉS pot
sortir a «Edita» o a les pantalles de gestió (Fotos, Pendents), que no es miren amb ella; mai a les
vistes compartides, ni tan sols en un avís o un missatge d'error.

### VI. Els records no s'esborren, s'amaguen
Treure un record (element, nota, vincle o foto) HA DE voler dir amagar-lo: les dades es conserven i
es poden recuperar, encara que sigui des de la base de dades. Cap migració pot destruir records.

Única excepció, les fotos. Se'n pot eliminar una:

- que no hagi sortit mai a cap element, perquè és una pujada per error; o
- que ja estigui amagada: primer s'amaga i després, en un altre pas, s'elimina.

Eliminar-la HA DE demanar sempre una confirmació que avisi que no es podrà recuperar.

Per què: una foto assignada per error, o que algú demana que no hi sigui, s'ha de poder treure de
debò. Els dos passos eviten perdre un record amb un sol gest.

### VII. Tests obligatoris
Cada requisit HA DE tenir com a mínim un test. El test s'escriu abans que el codi i s'ha de veure
fallar, pel motiu esperat, abans d'implementar res. Un requisit sense test no està acabat.

El codi anterior a aquesta constitució no cal cobrir-lo de cop: quan es canvia un comportament,
primer s'hi escriu el test.

### VIII. Repositori públic
Al repositori NO HI POT HAVER cap nom, correu, foto ni cap altra dada real de la família. Això
inclou codi, tests, exemples, especificacions, captures i missatges de commit. Els exemples HAN DE
ser inventats. Les dades reals i les claus secretes només viuen a Supabase o en fitxers locals
ignorats per git.

### IX. En Jordi decideix quan
Els commits, els push i les migracions NOMÉS es fan quan en Jordi ho demana. El permís val per a
l'acció demanada, no per a les següents. Cap automatisme ni eina els pot fer pel seu compte.

## Stack i restriccions

- Interfície: React amb Vite.
- Dades, autenticació i fitxers privats: Supabase.
- Tests: Vitest.
- Canviar una peça de l'stack o afegir-hi una dependència demana la justificació del principi I.
- La interfície i la documentació s'escriuen en català.

## Flux de treball

1. Especificació: cada requisit s'escriu de manera que es pugui comprovar amb un test.
2. Pla: es comprova contra els nou principis; les excepcions es justifiquen per escrit.
3. Tests: s'escriuen i es veuen fallar.
4. Codi: el mínim perquè els tests passin.
5. Revisió: `npm test` passa i no hi ha cap dada real entre els canvis.
6. Commit, push i migracions: quan en Jordi ho demani.

## Governança

Aquesta constitució preval sobre qualsevol altra pràctica del projecte. Si una especificació, un
pla o una tasca hi xoca, es canvia l'especificació, el pla o la tasca, o bé s'esmena la constitució.

- **Esmenes**: les aprova en Jordi. Cada esmena actualitza la versió i la data, i explica què canvia
  i com afecta el que ja existeix.
- **Versions**: MAJOR si es treu o es redefineix un principi; MINOR si s'afegeix o s'amplia un
  principi o una secció; PATCH si només s'aclareix la redacció.
- **Compliment**: cada pla i cada revisió de canvis comproven els nou principis. Un incompliment
  sense justificar atura el canvi. Els principis II, V, VI, VIII i IX no admeten més excepcions que
  les escrites aquí.

**Versió**: 2.0.0 | **Ratificada**: 2026-12-30 | **Última esmena**: 2027-01-01
