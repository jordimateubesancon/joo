# Quickstart: comprovar que treure una foto no l'esborra

Les ordres funcionaran quan la implementació estigui feta.

## Requisits

- Docker engegat i Node 20 o superior.
- `npm install`

**Mai** `supabase link` ni cap ordre amb `--remote`: podrien tocar les dades reals.

## Tests

```bash
npm test                 # regles i pantalles, sense Docker
npx supabase start       # el primer cop baixa les imatges i triga
npx supabase db reset    # refà la base LOCAL amb totes les migracions
npm run test:bd          # base de dades, permisos i fitxers
npx supabase stop
```

S'espera que tot passi. Amb Supabase aturat, `npm run test:bd` ha de fallar dient que cal engegar-lo.

## Comprovació a mà

Fes-la amb fotos de prova.

1. Puja una foto des de «Fotos», tria-la: surt «Elimina».
2. «Són de…», tria un element. A la fitxa, «Edita» → «Tria fotos»: hi ha «Treu d'aquí» i no hi ha
   «Elimina».
3. Treu-la. Ja no surt a l'element i és a «Fotos», a «Per dir de què són».
4. Tria-la a «Fotos»: surt «Amaga» i no «Elimina».
5. Tria-la amb una altra que no hagi sortit mai: surt «Amaga».
6. Torna-la a afegir a l'element: hi surt una sola vegada.

## Projecte real

Quan en Jordi ho decideixi: executar `0006_fotos_que_han_sortit.sql` al SQL Editor i després
publicar l'app. Regles i estats: [data-model.md](./data-model.md).
