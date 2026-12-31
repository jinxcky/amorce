-- Un rappel par jour, demandé par l'élève, à l'heure qu'il choisit. Rien n'est envoyé si la journée est déjà validée.
create table public.rappels (
  eleve_id uuid primary key references public.profils(id) on delete cascade,
  heure time not null check (heure between '07:00' and '21:00'),
  fuseau text not null check (length(fuseau) <= 60),
  adresse text not null unique check (length(adresse) <= 1000),
  dernier date
);
create table prive.secrets (nom text primary key, empreinte text not null);
alter table public.rappels enable row level security;
revoke all on public.rappels from anon, authenticated;
grant select (eleve_id, heure) on public.rappels to authenticated; -- l'adresse d'envoi n'est jamais relue
grant select, insert, update, delete on public.rappels to service_role;
create policy rappels_lecture on public.rappels for select to authenticated
  using (eleve_id = (select auth.uid()) or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));

create or replace function public.rappel_regler(p_heure time, p_fuseau text, p_adresse text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profils where id = auth.uid() and role = 'eleve') then raise exception 'compte eleve requis' using errcode = '42501'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_fuseau) then raise exception 'fuseau inconnu' using errcode = '22023'; end if;
  -- Seuls les services de notification des navigateurs : le serveur ne doit pas pouvoir être envoyé ailleurs.
  if p_adresse !~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/[^\s]+$' then raise exception 'adresse refusee' using errcode = '22023'; end if;
  delete from public.rappels where adresse = p_adresse and eleve_id <> auth.uid();
  insert into public.rappels(eleve_id, heure, fuseau, adresse) values (auth.uid(), p_heure, p_fuseau, p_adresse)
    on conflict (eleve_id) do update set heure = excluded.heure, fuseau = excluded.fuseau, adresse = excluded.adresse, dernier = null;
end $$;
create or replace function public.rappel_couper() returns void
language sql security definer set search_path = '' as $$ delete from public.rappels where eleve_id = auth.uid(); $$;

create or replace function prive.cle_serveur(p text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from prive.secrets where nom = 'rappels' and empreinte = encode(sha256(convert_to(p, 'UTF8')), 'hex')) then raise exception 'refuse' using errcode = '42501'; end if;
end $$;
create or replace function prive.jour_valide(p_eleve uuid, p_minuit timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.progres where eleve_id = p_eleve and cle ~ '^(ex|pj|rb|lab|ms|ep|qz|co|ra):'
      and (valeur->>'fait') collate "C" >= to_char(p_minuit at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS'))
    or coalesce((select sum(case when cle ~ '^se:[0-9]{10,14}:' and jsonb_typeof(valeur->'s') = 'number' and split_part(cle, ':', 2)::bigint >= extract(epoch from p_minuit) * 1000 then (valeur->>'s')::numeric else 0 end)
      from public.progres where eleve_id = p_eleve and cle like 'se:%'), 0) >= 300;
$$;
-- Appelée par le serveur du site toutes les quinze minutes. Un rappel est marqué comme envoyé avant de partir : jamais deux dans la journée.
create or replace function public.rappels_dus(p_cle text) returns setof text
language plpgsql security definer set search_path = '' as $$
begin
  perform prive.cle_serveur(p_cle);
  return query
  with ici as (select r.eleve_id, r.heure, now() at time zone r.fuseau as l, r.fuseau from public.rappels r join public.reglages g on g.eleve_id = r.eleve_id
      where (r.dernier is null or r.dernier < (now() at time zone r.fuseau)::date) and g.valeur->'rappel' is distinct from 'false'::jsonb),
    dus as (select eleve_id, l::date as j from ici where l::time >= heure and l::time < heure + interval '45 minutes'
      and not prive.jour_valide(eleve_id, date_trunc('day', l) at time zone fuseau))
  update public.rappels r set dernier = d.j from dus d where r.eleve_id = d.eleve_id returning r.adresse;
end $$;
create or replace function public.rappel_perdu(p_cle text, p_adresse text) returns void
language plpgsql security definer set search_path = '' as $$
begin perform prive.cle_serveur(p_cle); delete from public.rappels where adresse = p_adresse; end $$;
revoke all on function public.rappel_regler(time,text,text), public.rappel_couper(), public.rappels_dus(text), public.rappel_perdu(text,text) from public, anon, authenticated;
grant execute on function public.rappel_regler(time,text,text), public.rappel_couper() to authenticated;
grant execute on function public.rappels_dus(text), public.rappel_perdu(text,text) to anon; -- protégées par la clé du serveur
