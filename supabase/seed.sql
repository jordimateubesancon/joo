-- "jo" · Prototip 1 · Alta a mà d'un "jo" i dels seus membres
--
-- Abans: crea els usuaris a Authentication → Users → Add user → Create new user
--        (correu + contrasenya, amb "Auto Confirm User" marcat).
-- Després: canvia els valors de sota i executa-ho al SQL Editor.

do $$
declare
  nou_jo uuid;
begin
  insert into public.jo (nom) values ('Carme') returning id into nou_jo;

  -- La protagonista és un node, no un usuari (no té compte)
  insert into public.nodes (jo, tipus, nom) values (nou_jo, 'protagonista', 'Carme');

  -- Membres: un per línia (correu, rols)
  insert into public.membres (jo, usuari, rols)
  select nou_jo, u.id, m.rols
  from (values
    ('referent@exemple.cat',    array['referent','acompanyant']),
    ('acompanyant@exemple.cat', array['acompanyant'])
  ) as m(correu, rols)
  join auth.users u on u.email = m.correu;

  raise notice 'jo creat: %', nou_jo;
end $$;
