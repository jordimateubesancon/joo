# joO

Una app per conversar, mirant fotos, amb una persona diagnosticada d'Alzheimer.
La protagonista mai la fa servir sola: és una excusa per passar una estona junts.

**Estat: prototip 2 · àlbum navegable** — joO acompanya la conversa amb tres gestos: buscar, navegar i anotar.

- Inici: la protagonista al centre i, al voltant, què hi ha a joO (persones, animals, etapes, llocs, moments i sabers), amb fotos i quants n'hi ha. «Persones» obre el graf; la resta, els seus elements amb la foto gran.
- Mapa dels llocs: a «Llocs» es tria entre fotos i mapa. La posició es posa a «Edita»: tocant el mapa, buscant un nom o confirmant la que porten les fotos.
- Cerca, a l'Inici i al graf (sense accents): només queda el que es diu així i el que hi està connectat. Si no hi és, es crea al moment.
- Tot: llista de tots els elements, amb cercador i filtres per tipus.
- Graf (amb el nom que hi posa ella; cada relació sempre al mateix lloc: pares a dalt, fills a baix, germans a l'esquerra, parella a la dreta, la resta en una franja): la protagonista al centre i els seus connectats al voltant; tocar-ne un el porta al centre. Si n'hi ha molts, van per grups: les persones, per la relació (fills, néts, amics…). Una casella a la fitxa treu un element del graf.
- Fitxa: dades (nom, tipus, com l'anomena ella, quan, la recepta…) amb «Edita» al costat del nom (i eliminar l'element), fotos a pantalla completa (triar la principal o treure'n: es queden a Fotos), on, connectats, notes i pendents.
- Connectats: connectar elements sense escriure cap nota, canviar la paraula del vincle o treure'l. Entre persones es tria la relació (mare, fill, iaia, parella…) i des de l'altre costat es llegeix la inversa. Els germans, els avis i els néts es dedueixen dels pares.
- Anota: una nota (i si ho ha dit ella), enllaçar o crear elements al moment, deixar un pendent.
- Fotos: pujar-ne moltes i dir després de què són. La data i el GPS es llegeixen de la foto i només es proposen. Una foto pujada per error es pot eliminar; si ha sortit mai en un element, només es pot amagar. Les amagades es troben a «Amagades»: es poden tornar a mostrar o eliminar per sempre.
- Pendents: el que queda per fer, amb el seu element.

Stack: React (Vite) + Supabase (Postgres, autenticació, fitxers privats). Llicència: AGPL-3.0.

---

## Posada en marxa

### 1. Supabase
1. Crea un projecte a [supabase.com](https://supabase.com) (pla gratuït, regió a la UE).
2. **SQL Editor** → enganxa i executa, per ordre, els fitxers de `supabase/migrations/` (`0001_…` a `0007_…`).
3. **Authentication → Sign In / Providers**: desactiva *Allow new users to sign up*. Només entra qui dones d'alta tu.
4. **Authentication → Users → Add user → Create new user**: un usuari per persona (correu + contrasenya, *Auto Confirm User* marcat).
5. **SQL Editor** → edita i executa `supabase/seed.sql` (nom de la protagonista i correus dels membres).

> S'entra amb correu i contrasenya. El correu que Supabase porta de sèrie només envia a l'equip del projecte, així que l'enllaç màgic necessitaria un servidor de correu propi (SMTP). Arribarà amb les invitacions.

> El pla gratuït pausa el projecte després de 7 dies amb poca activitat. Avisa per correu, no es perd res i es reprèn amb un clic des del tauler.

### 2. En local
```bash
cp .env.example .env      # posa-hi la URL i la clau pública del projecte (Project Settings → API)
npm install
npm run dev
```

### 3. Tests
```bash
npm test                 # sense res engegat
npx supabase start       # Supabase local (cal Docker; el primer cop baixa les imatges)
npm run test:bd          # base de dades, permisos i fitxers, contra Supabase local
npx supabase stop
```
Si canvien les migracions, `npx supabase db reset` refà la base local. No facis mai `supabase link` ni `--remote`: esborraria dades reals.

### 4. Publicar (GitHub Pages)
1. **Settings → Pages → Source**: *GitHub Actions*.
2. **Settings → Secrets and variables → Actions → Variables**: `SUPABASE_URL` i `SUPABASE_KEY` (la clau pública; mai la secreta).
3. Cada push a `main` publica a `https://<usuari>.github.io/<repo>/`.

### 5. Serveis del mapa
El mapa i la cerca per nom fan servir els serveis gratuïts d'OpenStreetMap, sense clau ni cap garantia. Llegeix-ne les condicions abans de fer-ne un ús més gran que el d'una família: [imatges del mapa](https://operations.osmfoundation.org/policies/tiles/) i [cerca, Nominatim](https://operations.osmfoundation.org/policies/nominatim/). La cerca admet una petició per segon entre tots els usuaris, prohibeix buscar mentre s'escriu i demana no enviar-hi dades personals. El servei del mapa sap quina zona es mira; el de la cerca, el text que s'hi escriu.

Per canviar de servei, sense tocar codi: variables `MAPA_URL` (amb `{z}`, `{x}` i `{y}`) i `CERCA_URL` (compatible amb Nominatim) a GitHub, i tornar a publicar. En local, `VITE_MAPA_URL` i `VITE_CERCA_URL` a `.env`. Si el servei nou demana una altra cita, es canvia a `src/pantalles/llencMapa.js` i `src/pantalles/PosaPosicio.jsx`.

---

## Estructura

```
supabase/migrations/0001_prototip1.sql   taules, permisos (RLS) i bucket privat "mitjans"
supabase/migrations/0002_eliminar_fotos.sql  eliminar fotos pujades per error (només si no surten a cap element)
supabase/migrations/0003_prototip2.sql   prototip 2: notes, pendents i metadades de foto
supabase/migrations/0004_noms_membres.sql  nom de cada membre (qui ha escrit cada nota)
supabase/migrations/0005_animals.sql       tipus d'element nou: animal
supabase/migrations/0006_fotos_que_han_sortit.sql  una foto que ha sortit mai en un element no es pot eliminar
supabase/migrations/0007_eliminar_amagades.sql  una foto amagada sí que es pot eliminar
supabase/config.jsonc                    Supabase local, per als tests
supabase/seed.sql                        alta a mà d'un "jo" i els seus membres
src/api.js                               totes les crides a Supabase
src/fotos.js                             regles de Fotos: filtres i què es pot fer amb les triades
src/familia.js                           el que es dedueix de pares i parelles (germans, avis, néts), sense desar-ho
src/relacions.js                         relacions entre persones i com es llegeix un vincle des de cada costat
src/graf.js                              càlculs de la vista graf (qui surt al voltant i on)
src/cerca.js                             què queda al graf quan es busca un text
src/mapa.js                              càlculs del mapa dels llocs i la cerca per nom
src/inici.js                             què surt a l'Inici: els sis tipus i quants n'hi ha
src/pantalles/                           Entrar · Inici · Llista · Tipus · Graf · Fitxa · Connectats · Anota · Fotos · Pendents · Visor · TriaElement · Mapa · PosaPosicio
```

Principis: l'opció més simple (el que és complex porta la justificació al costat) i els records no s'esborren (com a màxim, s'amaguen). Només es pot eliminar una foto que no hagi sortit mai a cap element o que ja estigui amagada.
