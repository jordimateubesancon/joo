-- joO · Una foto amagada es pot eliminar per sempre (2027-01-01)
-- Amplia 0006: ara també s'accepten les fotos amagades, encara que hagin sortit en un element.
-- Primer s'amaga i després, en un altre pas, s'elimina. Només canvia la funció: en executar-ho no
-- s'esborra cap dada. Executar sencer al SQL Editor de Supabase; es pot executar més d'una vegada.
begin;

-- Elimina fotos (nodes 'mitja', els seus vincles i la fila a fitxers) i retorna les rutes dels
-- fitxers, que l'app esborra del bucket. Si una no es pot eliminar, no se n'elimina cap.
-- Les que ja no existeixen s'ignoren: l'app ho pot tornar a provar si es talla la connexió.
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

  -- Es bloquegen abans de comprovar-les: si algú en torna a mostrar una o l'afegeix a un element
  -- alhora, o ho fa abans (i es rebutja) o s'espera
  perform 1 from public.nodes n where n.id = any(ids) order by n.id for update;

  -- Visible i amb algun vincle, encara que estigui amagat: és un record
  if exists (
    select 1 from public.nodes n
    where n.id = any(ids) and not n.amagat
      and exists (select 1 from public.vincles v where v.origen = n.id or v.desti = n.id)
  ) then
    raise exception 'Alguna foto ha sortit en un element i no està amagada: primer s''ha d''amagar';
  end if;

  select array_agg(n.fitxer) into fitxer_ids
  from public.nodes n where n.id = any(ids) and n.fitxer is not null;

  select coalesce(array_agg(r), '{}') into rutes from (
    select f.ruta from public.fitxers f where f.id = any(fitxer_ids)
    union all
    select f.miniatura from public.fitxers f where f.id = any(fitxer_ids) and f.miniatura is not null
  ) s(r);

  delete from public.vincles where origen = any(ids) or desti = any(ids);
  delete from public.nodes where id = any(ids);
  delete from public.fitxers where id = any(fitxer_ids);

  return rutes;
end $$;

revoke execute on function public.elimina_fotos(uuid[]) from public, anon;
grant execute on function public.elimina_fotos(uuid[]) to authenticated;

commit;
