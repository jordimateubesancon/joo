-- "jo" · Prototip 1 · Esquema, permisos (RLS) i espai de fitxers
-- Subconjunt de tecnica.md §2. Executar sencer al SQL Editor de Supabase.
-- Principi: res no s'esborra (no hi ha polítiques DELETE; com a màxim, "amagat").

create extension if not exists pgcrypto;

-- ─── Taules ────────────────────────────────────────────────────────────────

create table public.jo (
  id     uuid primary key default gen_random_uuid(),
  nom    text not null,
  creat  timestamptz not null default now()
);

create table public.membres (
  jo      uuid not null references public.jo on delete cascade,
  usuari  uuid not null references auth.users on delete cascade,
  rols    text[] not null default '{acompanyant}',
  primary key (jo, usuari),
  check (rols <@ array['referent', 'acompanyant'])
);

create table public.fitxers (
  id         uuid primary key default gen_random_uuid(),
  jo         uuid not null references public.jo,
  ruta       text not null unique,          -- <jo>/<id>.jpg al bucket "mitjans"
  miniatura  text,                          -- <jo>/<id>_min.jpg
  tipus      text not null default 'foto',  -- foto (vídeo, àudio… més endavant)
  mida       integer,
  pujat_per  uuid references auth.users default auth.uid(),
  creat      timestamptz not null default now()
);

create table public.nodes (
  id         uuid primary key default gen_random_uuid(),
  jo         uuid not null references public.jo,
  tipus      text not null check (tipus in ('protagonista','persona','lloc','fet','saber','etapa','mitja')),
  nom        text,
  fitxer     uuid references public.fitxers,         -- només per a tipus 'mitja'
  atributs   jsonb not null default '{}',            -- porta: { "nota": "què evitar" }
  amagat     boolean not null default false,
  creat_per  uuid references auth.users default auth.uid(),
  creat      timestamptz not null default now()
);

create table public.vincles (
  id         uuid primary key default gen_random_uuid(),
  jo         uuid not null references public.jo,
  origen     uuid not null references public.nodes,
  desti      uuid not null references public.nodes,
  tipus      text not null,                          -- prototip 1: 'mostra' (foto → porta)
  atributs   jsonb not null default '{}',            -- 'mostra': { "ordre": 0 }
  amagat     boolean not null default false,
  creat_per  uuid references auth.users default auth.uid(),
  creat      timestamptz not null default now()
);

create table public.converses (
  id           uuid primary key default gen_random_uuid(),
  jo           uuid not null references public.jo,
  inici        timestamptz not null default now(),
  fi           timestamptz,
  presents     text,                                  -- "Qui hi sou avui?" (text lliure al prototip 1)
  estat        text not null default 'pendent' check (estat in ('pendent','tancada')),
  com_ha_anat  text,
  creat_per    uuid references auth.users default auth.uid()
);

create table public.esdeveniments (
  id        bigint generated always as identity primary key,
  conversa  uuid not null references public.converses,
  moment    timestamptz not null default now(),
  tipus     text not null check (tipus in ('inici','porta','apunta','final')),
  objecte   uuid references public.nodes,             -- la porta
  dades     jsonb not null default '{}'               -- 'apunta': { "foto": <node> }
);

create index on public.nodes (jo, tipus);
create index on public.vincles (desti, tipus);
create index on public.converses (jo, estat);
create index on public.esdeveniments (conversa);

-- ─── Permisos ──────────────────────────────────────────────────────────────

create or replace function public.es_membre(j uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.membres where jo = j and usuari = auth.uid());
$$;

alter table public.jo            enable row level security;
alter table public.membres       enable row level security;
alter table public.fitxers       enable row level security;
alter table public.nodes         enable row level security;
alter table public.vincles       enable row level security;
alter table public.converses     enable row level security;
alter table public.esdeveniments enable row level security;

-- "jo" i membres: només lectura des de l'app (l'alta es fa a mà, vegeu seed.sql)
create policy "jo: membres llegeixen" on public.jo
  for select to authenticated using (public.es_membre(id));
create policy "membres: membres llegeixen" on public.membres
  for select to authenticated using (public.es_membre(jo));

-- La resta: llegir, crear i modificar dins del propi "jo". Sense DELETE.
do $$
declare t text;
begin
  foreach t in array array['fitxers','nodes','vincles','converses'] loop
    execute format('create policy "%1$s: llegir"   on public.%1$I for select to authenticated using (public.es_membre(jo))', t);
    execute format('create policy "%1$s: crear"    on public.%1$I for insert to authenticated with check (public.es_membre(jo))', t);
    execute format('create policy "%1$s: canviar"  on public.%1$I for update to authenticated using (public.es_membre(jo)) with check (public.es_membre(jo))', t);
  end loop;
end $$;

create policy "esdeveniments: llegir" on public.esdeveniments
  for select to authenticated
  using (exists (select 1 from public.converses c where c.id = conversa and public.es_membre(c.jo)));
create policy "esdeveniments: crear" on public.esdeveniments
  for insert to authenticated
  with check (exists (select 1 from public.converses c where c.id = conversa and public.es_membre(c.jo)));

grant select on public.jo, public.membres to authenticated;
grant select, insert, update on public.fitxers, public.nodes, public.vincles, public.converses to authenticated;
grant select, insert on public.esdeveniments to authenticated;

-- ─── Fitxers: bucket privat ────────────────────────────────────────────────
-- Rutes: <jo>/<fitxer>.jpg. Accés només per URL signades i només als membres.

insert into storage.buckets (id, name, public)
values ('mitjans', 'mitjans', false)
on conflict (id) do nothing;

create policy "mitjans: membres llegeixen" on storage.objects
  for select to authenticated
  using (bucket_id = 'mitjans' and public.es_membre(((storage.foldername(name))[1])::uuid));

create policy "mitjans: membres pugen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'mitjans' and public.es_membre(((storage.foldername(name))[1])::uuid));
