-- La base est la source de vérité. Le navigateur propose, le serveur fusionne et renvoie ce qu'il a gardé.
alter table public.profils add column epoque int not null default 1; -- augmente à chaque restauration : les appareils en retard repartent du serveur

-- Journal pédagogique : on ajoute, on ne réécrit pas.
create table public.activites (
  eleve_id uuid not null references public.profils(id) on delete cascade,
  id uuid not null,
  le timestamptz not null,
  type text not null check (type in ('essai','question','indice','solution','version')),
  cible text not null check (length(cible) between 1 and 120),
  donnees jsonb not null default '{}'::jsonb check (octet_length(donnees::text) <= 2000),
  primary key (eleve_id, id)
);
create index activites_date on public.activites(eleve_id, le);

-- Versions successives du code.
create table public.versions (
  eleve_id uuid not null references public.profils(id) on delete cascade,
  id uuid not null,
  cle text not null check (length(cle) between 1 and 120),
  le timestamptz not null,
  note text not null default '' check (length(note) <= 120),
  code text not null check (octet_length(code) <= 24000),
  primary key (eleve_id, id)
);
create index versions_cle on public.versions(eleve_id, cle, le desc);

create table prive.copies (
  id bigint generated always as identity primary key,
  eleve_id uuid not null references public.profils(id) on delete cascade,
  le timestamptz not null default now(),
  raison text not null,
  lignes jsonb not null,
  reglages jsonb not null
);
create index copies_eleve on prive.copies(eleve_id, le desc);

alter table public.activites enable row level security;
alter table public.versions enable row level security;
revoke all on public.activites, public.versions from anon, authenticated;
grant select on public.activites, public.versions to authenticated;
grant select, insert, update, delete on public.activites, public.versions to service_role;
create policy activites_lecture on public.activites for select to authenticated
  using (eleve_id = (select auth.uid()) or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));
create policy versions_lecture on public.versions for select to authenticated
  using (eleve_id = (select auth.uid()) or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));

-- Plus aucune écriture directe : tout passe par enregistrer().
drop policy progres_ajout on public.progres;
drop policy progres_maj on public.progres;
revoke insert, update on public.progres from authenticated;

-- Même règle que src/coeur/fusion.ts : une réussite ne se perd pas, un compteur ne recule pas.
create or replace function prive.fusionner(a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare r jsonb; k text;
begin
  r := case when coalesce((b->>'m')::numeric, 0) >= coalesce((a->>'m')::numeric, 0) then a || b else b || a end;
  if a ? 'fait' and b ? 'fait' then r := jsonb_set(r, '{fait}', to_jsonb(least(a->>'fait' collate "C", b->>'fait' collate "C"))); end if;
  foreach k in array array['essais','indices','score','erreurs','s'] loop
    if a ? k and b ? k then r := jsonb_set(r, array[k], to_jsonb(greatest((a->>k)::numeric, (b->>k)::numeric))); end if;
  end loop;
  if a->'vues' = 'true'::jsonb or b->'vues' = 'true'::jsonb then r := jsonb_set(r, '{vues}', 'true'); end if;
  return r;
end $$;

create or replace function prive.progres_avant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.maj_le := now();
  if tg_op = 'INSERT' and (select count(*) from public.progres where eleve_id = new.eleve_id) >= 12000 then
    raise exception 'plafond de progression atteint';
  end if;
  return new;
end $$;

-- Un seul envoi, tout ou rien. Renvoie les lignes telles qu'elles sont en base : c'est cette réponse qui vaut confirmation.
create or replace function public.enregistrer(p_epoque int, p_progres jsonb default '[]', p_activites jsonb default '[]', p_versions jsonb default '[]')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := auth.uid(); v_epoque int; v_lignes jsonb;
begin
  select epoque into v_epoque from public.profils where id = v_id and role = 'eleve' for share;
  if v_epoque is null then raise exception 'compte eleve requis' using errcode = '42501'; end if;
  if v_epoque <> p_epoque then return jsonb_build_object('epoque', v_epoque, 'refuse', true); end if;
  if jsonb_array_length(p_progres) > 200 or jsonb_array_length(p_activites) > 200 or jsonb_array_length(p_versions) > 20 then
    raise exception 'envoi trop gros' using errcode = '22023';
  end if;
  with ecrit as (
    insert into public.progres as p (eleve_id, cle, valeur)
    select v_id, x->>'cle', x->'valeur' from jsonb_array_elements(p_progres) x where jsonb_typeof(x->'valeur') = 'object'
    on conflict (eleve_id, cle) do update set valeur = prive.fusionner(p.valeur, excluded.valeur)
    returning p.cle, p.valeur)
  select coalesce(jsonb_agg(jsonb_build_object('cle', cle, 'valeur', valeur)), '[]') into v_lignes from ecrit;
  insert into public.activites (eleve_id, id, le, type, cible, donnees)
    select v_id, (x->>'id')::uuid, least((x->>'le')::timestamptz, now()), x->>'type', x->>'cible', coalesce(x->'donnees', '{}')
    from jsonb_array_elements(p_activites) x on conflict do nothing;
  insert into public.versions (eleve_id, id, cle, le, note, code)
    select v_id, (x->>'id')::uuid, x->>'cle', least((x->>'le')::timestamptz, now()), coalesce(x->>'note', ''), x->>'code'
    from jsonb_array_elements(p_versions) x on conflict do nothing;
  -- Plafonds : 60 versions par création, 40 000 activités par élève, les plus anciennes partent d'abord.
  if jsonb_array_length(p_versions) > 0 then
    delete from public.versions v using (
      select id, row_number() over (partition by cle order by le desc, id) n from public.versions
      where eleve_id = v_id and cle in (select x->>'cle' from jsonb_array_elements(p_versions) x)) t
    where v.eleve_id = v_id and v.id = t.id and t.n > 60;
  end if;
  if jsonb_array_length(p_activites) > 0 and (select count(*) from public.activites where eleve_id = v_id) > 40000 then
    delete from public.activites where eleve_id = v_id and id in (select id from public.activites where eleve_id = v_id order by le limit 1000);
  end if;
  return jsonb_build_object('epoque', v_epoque, 'lignes', v_lignes, 'le', now());
end $$;

-- Copies de secours dans la base, chaque nuit : 14 quotidiennes puis 10 hebdomadaires.
create or replace function prive.copier(p_eleve uuid, p_raison text) returns bigint
language sql security definer set search_path = '' as $$
  insert into prive.copies (eleve_id, raison, lignes, reglages)
  select p_eleve, p_raison, coalesce((select jsonb_agg(jsonb_build_object('cle', cle, 'valeur', valeur)) from public.progres where eleve_id = p_eleve), '[]'),
         coalesce((select valeur from public.reglages where eleve_id = p_eleve), '{}')
  returning id;
$$;
create or replace function prive.copie_quotidienne() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform prive.copier(p.id, 'automatique') from public.profils p
    where p.role = 'eleve' and exists (select 1 from public.progres g where g.eleve_id = p.id and g.maj_le > coalesce((select max(c.le) from prive.copies c where c.eleve_id = p.id), '-infinity'));
  delete from prive.copies c using (
    select id, row_number() over (partition by eleve_id order by le desc) n,
           row_number() over (partition by eleve_id, date_trunc('week', le) order by le desc) s from prive.copies) t
  where c.id = t.id and t.n > 14 and (t.s > 1 or c.le < now() - interval '90 days');
end $$;

create or replace function prive.mon_eleve(p_eleve uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profils where id = p_eleve and parent_id = auth.uid()) then
    raise exception 'compte introuvable' using errcode = '42501';
  end if;
end $$;
create or replace function prive.remplacer(p_eleve uuid, p_lignes jsonb, p_raison text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform prive.copier(p_eleve, p_raison); -- on peut toujours revenir en arrière
  delete from public.progres where eleve_id = p_eleve;
  insert into public.progres (eleve_id, cle, valeur) select p_eleve, x->>'cle', x->'valeur' from jsonb_array_elements(p_lignes) x;
  get diagnostics n = row_count;
  update public.profils set epoque = epoque + 1 where id = p_eleve;
  return n;
end $$;

create or replace function public.copies_de(p_eleve uuid) returns table (id bigint, le timestamptz, raison text, lignes int)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform prive.mon_eleve(p_eleve);
  return query select c.id, c.le, c.raison, jsonb_array_length(c.lignes) from prive.copies c where c.eleve_id = p_eleve order by c.le desc;
end $$;
create or replace function public.copier_maintenant(p_eleve uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
begin
  perform prive.mon_eleve(p_eleve);
  if (select count(*) from prive.copies where eleve_id = p_eleve and le > now() - interval '1 hour') >= 10 then raise exception 'trop de copies, attends un peu' using errcode = '22023'; end if;
  return prive.copier(p_eleve, 'demandée');
end $$;
create or replace function public.restaurer_copie(p_eleve uuid, p_copie bigint) returns int
language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  perform prive.mon_eleve(p_eleve);
  select lignes into v from prive.copies where id = p_copie and eleve_id = p_eleve;
  if v is null then raise exception 'copie introuvable' using errcode = '22023'; end if;
  return prive.remplacer(p_eleve, v, 'avant restauration');
end $$;
-- Restauration depuis le fichier exporté par le parent : c'est la voie de secours si le projet entier disparaît.
create or replace function public.restaurer_export(p_eleve uuid, p_lignes jsonb, p_activites jsonb default '[]', p_versions jsonb default '[]') returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform prive.mon_eleve(p_eleve);
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) > 12000 or jsonb_array_length(p_activites) > 40000 or jsonb_array_length(p_versions) > 5000 then
    raise exception 'fichier refuse' using errcode = '22023';
  end if;
  n := prive.remplacer(p_eleve, p_lignes, 'avant import');
  insert into public.activites (eleve_id, id, le, type, cible, donnees) select p_eleve, (x->>'id')::uuid, (x->>'le')::timestamptz, x->>'type', x->>'cible', coalesce(x->'donnees', '{}') from jsonb_array_elements(p_activites) x on conflict do nothing;
  insert into public.versions (eleve_id, id, cle, le, note, code) select p_eleve, (x->>'id')::uuid, x->>'cle', (x->>'le')::timestamptz, coalesce(x->>'note', ''), x->>'code' from jsonb_array_elements(p_versions) x on conflict do nothing;
  return n;
end $$;

do $$ declare f text; begin
  foreach f in array array['enregistrer(int,jsonb,jsonb,jsonb)','copies_de(uuid)','copier_maintenant(uuid)','restaurer_copie(uuid,bigint)','restaurer_export(uuid,jsonb,jsonb,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

create extension if not exists pg_cron;
select cron.schedule('copies-de-secours', '17 2 * * *', 'select prive.copie_quotidienne()');
