-- joO · Prototip 2 · Àlbum navegable (2026-12-08)
-- Buscar, navegar i anotar. Reaprofita l'esquema del prototip 1 (0001, 0002).
-- Executar sencer al SQL Editor de Supabase, després de 0001 i 0002.
--
-- Què canvia:
--   · nodes: el tipus 'saber' ja hi era. Els atributs nous van a `atributs` (jsonb), sense columnes:
--       com_lanomena (text) · quan (text lliure: "estiu del 2013") · text (recepta) · ordre (etapes, enter)
--     Les portes del prototip 1 ja eren nodes normals: no cal migrar res.
--   · vincles: tipus lliure ("hi era", "va passar a", "la feia a"); les fotos, com abans, amb 'mostra'.
--   · fitxers: metadades de la foto (data i GPS), si n'hi ha.
--   · Nou: notes + notes_sobre, pendents.
--   · converses i esdeveniments queden sense fer servir (no s'esborren).
--
-- Principi: res no s'esborra (sense DELETE; com a màxim, "amagat").
-- ⚖️ Sense funció de cerca al servidor: un joO té centenars d'elements, no milers.
--    L'app els carrega i filtra al navegador (sense accents ni majúscules).

-- ─── Fitxers: metadades de la foto ─────────────────────────────────────────
-- Llegides al navegador en pujar-la (EXIF). Només es mostren o es proposen: no s'imposen.

alter table public.fitxers
  add column data_foto  timestamp,          -- DateTimeOriginal (hora local de la càmera, sense zona)
  add column lat        double precision,
  add column lon        double precision;

-- ─── Vincles: navegar en totes dues direccions ─────────────────────────────

create index on public.vincles (origen, tipus);

-- ─── Notes ─────────────────────────────────────────────────────────────────
-- Cada nota porta autor i moment (⚖️ sense registre de converses).
-- Una nota pot anar sobre diversos elements (notes_sobre).

create table public.notes (
  id           uuid primary key default gen_random_uuid(),
  jo           uuid not null references public.jo,
  autor        uuid references auth.users default auth.uid(),
  moment       timestamptz not null default now(),
  text         text not null check (length(btrim(text)) > 0),
  ho_diu_ella  boolean not null default false,
  amagat       boolean not null default false
);

create table public.notes_sobre (
  nota  uuid not null references public.notes,
  node  uuid not null references public.nodes,
  primary key (nota, node)
);

create index on public.notes (jo, moment desc);
create index on public.notes_sobre (node);

-- ─── Pendents ──────────────────────────────────────────────────────────────
-- "Buscar més fotos del refugi". L'element és opcional (un pendent ràpid en plena conversa).

create table public.pendents (
  id      uuid primary key default gen_random_uuid(),
  jo      uuid not null references public.jo,
  node    uuid references public.nodes,
  text    text not null check (length(btrim(text)) > 0),
  autor   uuid references auth.users default auth.uid(),
  creat   timestamptz not null default now(),
  fet     timestamptz,                       -- null = obert
  amagat  boolean not null default false
);

create index on public.pendents (jo) where fet is null and not amagat;
create index on public.pendents (node);

-- ─── Permisos ──────────────────────────────────────────────────────────────

alter table public.notes       enable row level security;
alter table public.notes_sobre enable row level security;
alter table public.pendents    enable row level security;

-- notes i pendents: llegir, crear i modificar dins del propi joO. Sense DELETE.
do $$
declare t text;
begin
  foreach t in array array['notes','pendents'] loop
    execute format('create policy "%1$s: llegir"   on public.%1$I for select to authenticated using (public.es_membre(jo))', t);
    execute format('create policy "%1$s: crear"    on public.%1$I for insert to authenticated with check (public.es_membre(jo))', t);
    execute format('create policy "%1$s: canviar"  on public.%1$I for update to authenticated using (public.es_membre(jo)) with check (public.es_membre(jo))', t);
  end loop;
end $$;

-- notes_sobre: la nota i l'element han de ser del mateix joO, i d'un joO propi.
create policy "notes_sobre: llegir" on public.notes_sobre
  for select to authenticated
  using (exists (select 1 from public.notes n where n.id = nota and public.es_membre(n.jo)));

create policy "notes_sobre: crear" on public.notes_sobre
  for insert to authenticated
  with check (exists (
    select 1 from public.notes n join public.nodes d on d.jo = n.jo
    where n.id = nota and d.id = node and public.es_membre(n.jo)
  ));

grant select, insert, update on public.notes, public.pendents to authenticated;
grant select, insert on public.notes_sobre to authenticated;
