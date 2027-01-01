# Research: Eliminar per sempre una foto amagada

## 1. En quin ordre s'esborra

- **Decision**: primer les dades, en una sola transacció; després els fitxers.
- **Rationale**: així el permís dels fitxers no canvia, i la imatge d'una foto que existeix no es pot
  esborrar mai. Si falla el segon pas, sobra una imatge; no es perd cap record.
- **Alternatives considered**: primer els fitxers (caldria poder esborrar la imatge d'una foto que
  encara existeix).

## 2. Com es torna a provar

- **Decision**: l'app ja té les rutes de les fotos carregades. Repetir tota l'operació és segur: les
  que ja no existeixen s'ignoren, i després s'esborren els fitxers.
- **Rationale**: funciona igual si s'ha tallat abans, durant o després d'esborrar les dades.
- **Alternatives considered**: una columna que recordi les imatges pendents i un avís permanent. En
  Jordi ha triat advertir de no tancar joO.

## 3. Com se sap que la imatge ja no existeix

- **Decision**: després d'esborrar, es demana l'adreça de cada fitxer; si n'hi ha cap, és un error.
- **Rationale**: el magatzem no sempre dona error quan no esborra.
- **Alternatives considered**: refiar-se de la resposta.

## 4. Si algú la torna a mostrar alhora

- **Decision**: la funció bloqueja les files de les fotos abans de comprovar-les.
- **Rationale**: ara esborra vincles, i la clau forana ja no n'hi ha prou per aturar-ho. Amb el
  bloqueig, tornar-la a mostrar o afegir-la a un element passa abans (i es rebutja) o després (i ja
  no hi és).
- **Alternatives considered**: comprovar-ho sense bloquejar.
