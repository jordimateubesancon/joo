# Quickstart: comprovar «Elimina per sempre»

```bash
npm test
npx supabase start
npx supabase migration up   # només la base local; mai amb --remote
npm run test:bd
```

A mà, amb fotos inventades i contra Supabase local:

1. Posa dues fotos a un element i amaga'n una.
2. «Amagades», tria-la: «Torna-la a mostrar» i, després, «Elimina per sempre».
3. L'avís diu que no es podrà recuperar i el nom de l'element. Digues que no: continua triada.
4. Torna-hi i digues que sí: desapareix. L'element i l'altra foto continuen igual.
5. Atura Supabase local a mig fer, o talla la connexió: surt l'avís de no tancar joO, amb «Torna-ho a
   provar». Ves a l'Inici i torna a «Fotos»: l'avís hi és. Recarregar la pàgina demana confirmació.
6. Recupera la connexió i torna-ho a provar: l'avís desapareix.

Projecte real: executar `0007_eliminar_amagades.sql` al SQL Editor i, després, publicar.
