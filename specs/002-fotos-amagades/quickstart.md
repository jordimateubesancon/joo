# Quickstart: comprovar «Amagades»

```bash
npm test
npx supabase start
npm run test:bd
```

A mà, amb fotos de prova i contra Supabase local:

1. «Fotos»: hi ha tres filtres i l'últim és «Amagades», també si és (0).
2. Posa una foto a un element. A «Totes», tria-la i «Amaga»: l'avís diu que serà a «Amagades».
3. Ja no surt a «Totes» ni a l'element.
4. «Amagades»: hi és, amb el nom de l'element a sota. En triar-la, només hi ha «Torna-les a mostrar».
5. Torna-la a mostrar: surt a «Totes» i a l'element, al mateix lloc.
6. Tria una foto i canvia de filtre: ja no n'hi ha cap de triada.
7. Surt de «Fotos» amb «Amagades» triat i torna-hi: s'obre a «Per dir de què són».

Model: [data-model.md](./data-model.md).
