-- joO · Tipus d'element nou: 'animal' (la Nala, el burro Roseau…).
-- Només amplia la llista de tipus permesos: no canvia cap dada. Es pot executar més d'una vegada.
begin;

alter table public.nodes drop constraint if exists nodes_tipus_check;
alter table public.nodes add constraint nodes_tipus_check
  check (tipus in ('protagonista','persona','animal','lloc','fet','saber','etapa','mitja'));

commit;
