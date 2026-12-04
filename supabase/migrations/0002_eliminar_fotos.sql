-- "jo" · Eliminar fotos pujades per error (2026-12-04)
-- Matisa "res no s'esborra": una foto es pot eliminar NOMÉS si no forma part de cap porta.
-- Si ja és en una porta, només es pot amagar. Executar sencer al SQL Editor de Supabase.

-- Elimina fotos (nodes 'mitja' + fila a fitxers) i retorna les rutes dels fitxers
-- perquè l'app els esborri del bucket.
create or replace function public.elimina_fotos(ids uuid[])
returns text[]
language plpgsql security definer set search_path = public
as $$
declare
  fitxer_ids uuid[];
  rutes text[];
begin
  if exists (
    select 1 from public.nodes n
    where n.id = any(ids) and (n.tipus <> 'mitja' or not public.es_membre(n.jo))
  ) then
    raise exception 'Només es poden eliminar fotos del teu "jo"';
  end if;

  if exists (select 1 from public.vincles v where v.origen = any(ids) and not v.amagat) then
    raise exception 'Alguna foto forma part d''una porta: només es pot amagar';
  end if;

  select array_agg(n.fitxer) into fitxer_ids
  from public.nodes n where n.id = any(ids) and n.fitxer is not null;

  select coalesce(array_agg(r), '{}') into rutes from (
    select f.ruta from public.fitxers f where f.id = any(fitxer_ids)
    union all
    select f.miniatura from public.fitxers f where f.id = any(fitxer_ids) and f.miniatura is not null
  ) s(r);

  -- Vincles amagats (fotos que un dia van ser en una porta i se'n van treure)
  delete from public.vincles where origen = any(ids) or desti = any(ids);
  delete from public.nodes where id = any(ids);
  delete from public.fitxers where id = any(fitxer_ids);

  return rutes;
end $$;

revoke execute on function public.elimina_fotos(uuid[]) from public, anon;
grant execute on function public.elimina_fotos(uuid[]) to authenticated;

-- Permís per esborrar els fitxers del bucket (només dins del propi "jo")
create policy "mitjans: membres eliminen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'mitjans' and public.es_membre(((storage.foldername(name))[1])::uuid));
