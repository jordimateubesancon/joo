# jo

Una app per conversar, mirant fotos, amb una persona diagnosticada d'Alzheimer.
La protagonista mai la fa servir sola: és una excusa per passar una estona junts.

**Estat: prototip 1** — pantalla de conversa amb fotos pujades a mà, sense agent.
Volem saber si l'app fa la conversa més fàcil o més rica que mirar junts la galeria del mòbil o un àlbum.

- Àlbum: pujar fotos i agrupar-les en **portes** (Cadaqués, la tieta Pepa, la fàbrica…), amb una nota de "què evitar".
- Preparació: triar 2–3 portes abans de la conversa.
- Conversa: una foto a pantalla completa i dos botons, **apunta** (una altra foto de la porta) i **una altra porta**.
- "Com ha anat?": un text lliure. L'app també anota sola què s'ha mirat.

Stack: React (Vite) + Supabase (Postgres, autenticació, fitxers privats). Llicència: AGPL-3.0.

---

## Posada en marxa

### 1. Supabase
1. Crea un projecte a [supabase.com](https://supabase.com) (pla gratuït, regió a la UE).
2. **SQL Editor** → enganxa i executa, per ordre, els fitxers de `supabase/migrations/` (`0001_…` a `0004_…`).
3. **Authentication → Sign In / Providers**: desactiva *Allow new users to sign up*. Només entra qui dones d'alta tu.
4. **Authentication → Users → Add user → Create new user**: un usuari per persona (correu + contrasenya, *Auto Confirm User* marcat).
5. **SQL Editor** → edita i executa `supabase/seed.sql` (nom de la protagonista i correus dels membres).

> Al prototip 1 s'entra amb correu i contrasenya. El correu que Supabase porta de sèrie només envia a l'equip del projecte, així que l'enllaç màgic necessitaria un servidor de correu propi (SMTP). Arribarà amb les invitacions.

> El pla gratuït pausa el projecte després de 7 dies amb poca activitat. Avisa per correu, no es perd res i es reprèn amb un clic des del tauler.

### 2. En local
```bash
cp .env.example .env      # posa-hi la URL i la clau pública del projecte (Project Settings → API)
npm install
npm run dev
```

### 3. Publicar (GitHub Pages)
1. **Settings → Pages → Source**: *GitHub Actions*.
2. **Settings → Secrets and variables → Actions → Variables**: `SUPABASE_URL` i `SUPABASE_KEY` (la clau pública; mai la secreta).
3. Cada push a `main` publica a `https://<usuari>.github.io/<repo>/`.

---

## Estructura

```
supabase/migrations/0001_prototip1.sql   taules, permisos (RLS) i bucket privat "mitjans"
supabase/migrations/0002_eliminar_fotos.sql  eliminar fotos pujades per error (només si no són en cap porta)
supabase/migrations/0003_prototip2.sql   prototip 2: notes, pendents i metadades de foto
supabase/migrations/0004_noms_membres.sql  nom de cada membre (qui ha escrit cada nota)
supabase/seed.sql                        alta a mà d'un "jo" i els seus membres
src/api.js                               totes les crides a Supabase
src/pantalles/                           Entrar · Album · Preparacio · Conversa · ComHaAnat
```

Principis: l'opció més simple (el que és complex porta la justificació al costat) i els records no s'esborren (com a màxim, s'amaguen). Només es pot eliminar una foto pujada per error que no sigui en cap porta.
