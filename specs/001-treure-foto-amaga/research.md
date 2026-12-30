# Research: Treure una foto de la fitxa no l'esborra, l'amaga

## 1. Com se sap si una foto ha sortit mai en un element

- **Decision**: una foto ha sortit si té algun vincle, visible o amagat.
- **Rationale**: treure una foto ja amaga el vincle i no l'esborra. L'historial hi és, també per a
  les fotos d'abans d'aquest canvi. La consulta de «Fotos» ja porta els vincles amagats.
- **Alternatives considered**: una columna `ha_sortit` (dada duplicada, que es pot desquadrar).

## 2. Com ho fa complir la base de dades

- **Decision**: `elimina_fotos` rebutja la petició si alguna foto té un vincle, i deixa d'esborrar
  vincles.
- **Rationale**: avui només mira els vincles visibles i esborra els amagats. Sense aquest esborrat,
  si algú afegeix la foto a un element mentre s'elimina, la clau forana atura l'operació sencera.
- **Alternatives considered**: comprovar-ho només a l'app (no compleix FR-007).

## 3. Esborrar el fitxer directament

- **Decision**: la política d'esborrar del bucket `mitjans` només ho permet si la ruta no consta a
  `fitxers`, ni com a foto ni com a miniatura.
- **Rationale**: avui un membre pot esborrar la imatge d'un record sense passar per `elimina_fotos`.
  L'app ja elimina primer les files i després els fitxers: el flux bo continua funcionant.
- **Alternatives considered**: treure el permís (els fitxers eliminats quedarien al bucket).

## 4. On es proven les regles de la base de dades

- **Decision**: Supabase local, amb la CLI com a dependència de desenvolupament (`npx supabase`).
- **Rationale**: decisió d'en Jordi. Es prova amb la sessió, els permisos i els fitxers de debò.
  Els noms `0001_…` es mantenen; que la CLI els apliqui en ordre és el primer que es comprova.
- **Alternatives considered**: PGlite (més simple, però simula `auth` i `storage`); Supabase dins
  de DDEV (serveis a mantenir a mà; la CLI ja fa aquest paper i hi pot conviure).

Requisits, segons la documentació de Supabase: Node 20 o superior i un Docker amb uns 7 GB de
memòria. L'ordinador de desenvolupament els compleix.

Font: <https://supabase.com/docs/guides/local-development/cli-workflows>

## 5. Que els tests no toquin mai el projecte real

- **Decision**:
  - No s'executa mai `supabase link` ni cap ordre amb `--remote`.
  - Els tests demanen l'adreça i les claus a `supabase status`; no llegeixen `.env`.
  - Si l'adreça no és `127.0.0.1` o `localhost`, s'aturen abans de fer res.
- **Rationale**: `.env` apunta al projecte real, i `db reset --remote` esborra la base enllaçada.
- **Alternatives considered**: un `.env.test` (una altra còpia de claus, fàcil de confondre).

## 6. Dades de prova

- **Decision**: cada test crea el seu joO, usuaris i fotos inventats. La càrrega automàtica de
  `seed.sql` es desactiva a `config.jsonc`.
- **Rationale**: `seed.sql` és una plantilla per a l'alta a mà, amb correus d'exemple que no
  existeixen en local.
- **Alternatives considered**: reaprofitar `seed.sql` (barrejaria dos usos).
