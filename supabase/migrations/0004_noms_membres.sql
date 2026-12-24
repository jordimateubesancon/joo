-- joO · Nom de cada membre (2026-12-24)
-- Les notes diuen qui les ha escrit: "Jordi, 24/12". L'app només coneix l'usuari (uuid),
-- no el nom ni el correu dels altres, així que el nom es desa al membre.
-- Executar sencer al SQL Editor de Supabase, després de 0003.

alter table public.membres add column nom text;

-- Posa el nom de cada membre a partir del seu correu (canvia els valors i executa-ho).
-- ⚖️ Es fa a mà, com l'alta de membres: no cal pantalla de perfil per a una prova.
update public.membres m
set nom = v.nom
from (values
  ('el-teu@correu.cat', 'Jordi')
) as v(correu, nom)
join auth.users u on u.email = v.correu
where m.usuari = u.id;
