# Implementation Plan: Inici en pètals i cerca dins del graf

**Branch**: `cerca-graf` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

`src/cerca.js` calcula què queda amb un text. Inici, Graf i Tipus comparteixen el text, que viu a
App. `petals` reparteix els sis tipus. Cap dependència ni migració.

## Constitution Check

| Principi | Resultat |
|---|---|
| I. Simplicitat | Passa: cap pantalla nova; un mòdul de càlcul i un camp de text compartit |
| II. Mai un examen | Passa |
| III. Suporta la conversa | Passa: buscar costa segons i no treu del graf |
| IV. Sensorial i constant | Passa amb justificació: els tipus passen a cercle perquè es llegeixin com un tot al voltant d'ella, cadascun al mateix costat. En buscar, el que s'ha trobat surt a dalt, perquè a baix quedaria sota el teclat; la resta conserva el lloc relatiu |
| V. Una sola pantalla | Passa: el que té «No surt al graf» no surt mai en aquesta cerca |
| VI. S'amaguen | No hi afecta |
| VII. Tests | Passa: `tests/cerca.test.js` i `tests/inici.test.js` |
| VIII. Repositori públic | Passa: dades inventades |
| IX. En Jordi decideix | Passa |
