# Quickstart: comprovar el mapa dels llocs

```bash
npm install
npm test
npx supabase start
npm run test:bd
```

A mà, amb llocs i fotos inventats. `npm run dev` sol fa servir el `.env`, que pot apuntar al projecte
real: cal engegar-lo amb `VITE_SUPABASE_URL` i `VITE_SUPABASE_KEY` de la base local.

1. Crea tres llocs i un moment connectat amb un dels tres. «Llocs» s'obre en fotos; tria «Mapa»: mapa
   general i tots tres a «Altres llocs», sense cap avís.
2. «Edita» d'un lloc: canvia-li el nom sense desar, toca el mapa i confirma. El nom escrit continua
   allà. Desa i torna a «Edita»: hi ha el nom nou i la posició.
3. Corregeix el punt; toca'n un altre i cancel·la; treu-lo i torna'l a posar.
4. Posa el segon lloc al mateix punt. Al mapa surten junts; toca'ls i obre'n cadascun.
5. Mou i acosta el mapa, obre un lloc i torna enrere: mateixa zona i mateixa cerca.
6. Busca el moment: només queda el seu lloc. Esborra la cerca: hi tornen tots.
7. Marca «No surt al graf» en un lloc: no surt ni al mapa ni a «Altres llocs».
8. Puja a un lloc sense posició fotos que en portin: a «Edita» surt la proposta. Sense confirmar-la, no
   surt al mapa. Confirma-la amb un toc.
9. Cerca per nom: mentre escrius, la pestanya de xarxa no mostra cap petició. En prémer «Busca», una de
   sola, amb el text escrit. Tria un resultat i confirma'l.
10. Talla la connexió: avís tranquil, i els llocs es continuen obrint des de «Fotos».
11. Repeteix els passos 1, 2 i 4 en un mòbil petit: es veu que hi ha més coses sota el mapa.

En acabar: `npx supabase stop`.

## Quantes fotos porten posició (opcional)

Consulta de només lectura, per al SQL Editor:

```sql
select count(*) filter (where lat is not null and lon is not null) as amb_posicio, count(*) as total
from fitxers;
```
