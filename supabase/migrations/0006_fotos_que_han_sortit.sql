-- joO · Una foto que ha sortit mai en un element no es pot eliminar (2026-12-30)
-- Estreny 0002, que només mirava on surt ara: una foto treta d'un element també és un record.
-- No canvia cap dada. Executar sencer al SQL Editor de Supabase; es pot executar més d'una vegada.
begin;

-- Elimina fotos (nodes 'mitja' + fila a fitxers) i retorna les rutes dels fitxers
-- perquè l'app els esborri del bucket. Si una no es pot eliminar, no se n'elimina cap.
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
    raise exception 'Només es poden eliminar fotos del teu joO';
  end if;

  -- Qualsevol vincle compta, també els amagats
  if exists (select 1 from public.vincles v where v.origen = any(ids) or v.desti = any(ids)) then
    raise exception 'Alguna foto ha sortit en un element: només es pot amagar';
  end if;

  select array_agg(n.fitxer) into fitxer_ids
  from public.nodes n where n.id = any(ids) and n.fitxer is not null;

  select coalesce(array_agg(r), '{}') into rutes from (
    select f.ruta from public.fitxers f where f.id = any(fitxer_ids)
    union all
    select f.miniatura from public.fitxers f where f.id = any(fitxer_ids) and f.miniatura is not null
  ) s(r);

  -- Els vincles no s'esborren mai: si algú n'acaba d'afegir un, la clau forana ho atura tot
  delete from public.nodes where id = any(ids);
  delete from public.fitxers where id = any(fitxer_ids);

  return rutes;
end $$;

revoke execute on function public.elimina_fotos(uuid[]) from public, anon;
grant execute on function public.elimina_fotos(uuid[]) to authenticated;

-- Del bucket només es pot esborrar el que ja no és de cap foto
drop policy if exists "mitjans: membres eliminen" on storage.objects;
create policy "mitjans: membres eliminen" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'mitjans'
    and public.es_membre(((storage.foldername(name))[1])::uuid)
    and not exists (
      select 1 from public.fitxers f where f.ruta = objects.name or f.miniatura = objects.name
    )
  );

commit;
