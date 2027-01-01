# Implementation Plan: Inici per mirar i triar

**Branch**: `inici-graf` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

L'Inici d'ara passa a ser la pantalla «Llista». El nou Inici reaprofita el dibuix del graf
(`disposicio`) i una pantalla nova, «Tipus», ensenya els elements d'un tipus. Cap dependència,
cap taula, cap migració.

## Constitution Check

| Principi | Resultat |
|---|---|
| I. Simplicitat | Passa amb justificació: una pantalla nova (Tipus). Alternativa descartada: la llista filtrada, que és text i gestió, no fotos per mirar |
| II. Mai un examen | Passa: el número compta el que hi ha a l'àlbum, no el que ella recorda; sense «0» |
| III. Suporta la conversa | Passa: mostra què hi ha i no proposa res |
| IV. Sensorial i constant | Passa amb justificació: l'Inici canvia de lloc el cercador i els botons, perquè la pantalla que es mira amb ella no sigui de gestió. Els sis tipus tenen lloc fix |
| V. Una sola pantalla | Passa: respecta «No surt al graf» i treu el nombre de pendents de l'Inici |
| VI. S'amaguen | No hi afecta |
| VII. Tests | Passa: taula de sota |
| VIII. Repositori públic | Passa: dades inventades |
| IX. En Jordi decideix | Passa |

### Requisits i tests

Tots a `tests/inici.test.js`. Les pantalles es miren pel codi, com a `tests/fitxa.test.js`, i es
comproven al navegador.

## Source Code

```text
src/
├── App.jsx                # navegació: llista i tipus
├── inici.js               # NOU: els sis grups i què hi surt
├── text.js                # Moment
└── pantalles/
    ├── Inici.jsx          # refet
    ├── Llista.jsx         # NOU: l'Inici d'abans
    ├── Tipus.jsx          # NOU
    ├── llenc.jsx          # NOU: el que comparteixen Inici i Graf
    └── Graf.jsx
```
