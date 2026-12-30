-- Amorce : socle des comptes et de la progression.
-- Aucun e-mail, aucun nom réel : un identifiant choisi et un mot de passe suffisent.
create schema if not exists prive;
revoke all on schema prive from public, anon, authenticated;

create table public.profils (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('parent','eleve')),
  identifiant text not null unique check (identifiant ~ '^[a-z0-9_-]{3,24}$'),
  parent_id uuid references public.profils(id) on delete cascade,
  cree_le timestamptz not null default now(),
  check ((role = 'eleve') = (parent_id is not null))
);
create index profils_parent on public.profils(parent_id);

create table public.progres (
  eleve_id uuid not null references public.profils(id) on delete cascade,
  cle text not null check (length(cle) between 1 and 120),
  valeur jsonb not null check (octet_length(valeur::text) <= 24000),
  maj_le timestamptz not null default now(),
  primary key (eleve_id, cle)
);
create index progres_maj on public.progres(eleve_id, maj_le);

create table public.reglages (
  eleve_id uuid primary key references public.profils(id) on delete cascade,
  valeur jsonb not null default '{}'::jsonb check (octet_length(valeur::text) <= 8000),
  maj_le timestamptz not null default now()
);

create table public.journal (
  id bigint generated always as identity primary key,
  compte_id uuid not null references public.profils(id) on delete cascade,
  evenement text not null check (length(evenement) <= 60),
  le timestamptz not null default now()
);
create index journal_compte on public.journal(compte_id, le desc);

-- Tables internes : jamais exposées par l'API.
create table prive.invitations (
  code_hash text primary key,
  expire_le timestamptz not null,
  utilise_le timestamptz
);
create table prive.secours (
  compte_id uuid primary key references public.profils(id) on delete cascade,
  code_hash text not null
);
create table prive.tentatives (
  id bigint generated always as identity primary key,
  portee text not null,
  le timestamptz not null default now()
);
create index tentatives_portee on prive.tentatives(portee, le);

-- Horodatage serveur et plafond de lignes par élève.
create or replace function prive.progres_avant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.maj_le := now();
  if tg_op = 'INSERT' and
     (select count(*) from public.progres where eleve_id = new.eleve_id) >= 4000 then
    raise exception 'plafond de progression atteint';
  end if;
  return new;
end $$;
create trigger progres_avant before insert or update on public.progres
for each row execute function prive.progres_avant();

-- Règles d'accès (RLS). Tout ce qui n'est pas permis ici est refusé.
alter table public.profils enable row level security;
alter table public.progres enable row level security;
alter table public.reglages enable row level security;
alter table public.journal enable row level security;

revoke all on public.profils, public.progres, public.reglages, public.journal from anon, authenticated;
grant select on public.profils, public.journal to authenticated;
grant select, insert, update on public.progres to authenticated;
grant select on public.reglages to authenticated;
grant update (valeur) on public.reglages to authenticated;

create policy profils_lecture on public.profils for select to authenticated
  using (id = (select auth.uid()) or parent_id = (select auth.uid()));

create policy progres_lecture on public.progres for select to authenticated
  using (eleve_id = (select auth.uid())
    or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));
create policy progres_ajout on public.progres for insert to authenticated
  with check (eleve_id = (select auth.uid()));
create policy progres_maj on public.progres for update to authenticated
  using (eleve_id = (select auth.uid())) with check (eleve_id = (select auth.uid()));

create policy reglages_lecture on public.reglages for select to authenticated
  using (eleve_id = (select auth.uid())
    or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));
-- Seul le parent modifie les réglages : l'élève ne peut pas s'ouvrir un contenu.
create policy reglages_maj on public.reglages for update to authenticated
  using (eleve_id in (select id from public.profils where parent_id = (select auth.uid())))
  with check (eleve_id in (select id from public.profils where parent_id = (select auth.uid())));

create policy journal_lecture on public.journal for select to authenticated
  using (compte_id = (select auth.uid())
    or compte_id in (select id from public.profils where parent_id = (select auth.uid())));

-- Fonctions réservées à la fonction Edge « compte » (rôle service_role).
create or replace function public.srv_limite(p_portee text, p_max int, p_minutes int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_portee));
  delete from prive.tentatives where le < now() - interval '24 hours';
  select count(*) into n from prive.tentatives
    where portee = p_portee and le > now() - make_interval(mins => p_minutes);
  if n >= p_max then return false; end if;
  insert into prive.tentatives(portee) values (p_portee);
  return true;
end $$;

create or replace function public.srv_oublier(p_portee text) returns void
language sql security definer set search_path = '' as $$
  delete from prive.tentatives where portee = p_portee;
$$;

create or replace function public.srv_invitation(p_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update prive.invitations set utilise_le = now()
    where code_hash = p_hash and utilise_le is null and expire_le > now();
  return found;
end $$;

create or replace function public.srv_rendre_invitation(p_hash text) returns void
language sql security definer set search_path = '' as $$
  update prive.invitations set utilise_le = null where code_hash = p_hash;
$$;

create or replace function public.srv_creer_profil(p_id uuid, p_role text, p_identifiant text, p_parent uuid, p_secours text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_role = 'eleve' and (select count(*) from public.profils where parent_id = p_parent) >= 6 then
    raise exception 'plafond de profils atteint';
  end if;
  insert into public.profils(id, role, identifiant, parent_id) values (p_id, p_role, p_identifiant, p_parent);
  if p_role = 'eleve' then insert into public.reglages(eleve_id) values (p_id); end if;
  if p_secours is not null then insert into prive.secours values (p_id, p_secours); end if;
end $$;

create or replace function public.srv_secours(p_identifiant text, p_hash text, p_nouveau text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  update prive.secours s set code_hash = p_nouveau from public.profils p
    where p.id = s.compte_id and p.identifiant = p_identifiant and s.code_hash = p_hash
    returning s.compte_id into v;
  return v;
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'srv_limite(text,int,int)','srv_oublier(text)','srv_invitation(text)','srv_rendre_invitation(text)',
    'srv_creer_profil(uuid,text,text,uuid,text)','srv_secours(text,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- Verrou : aucun compte ne naît hors de la fonction Edge, même si l'inscription
-- publique de Supabase reste ouverte. Le profil doit exister à la fin de la transaction
-- ou le compte reste sans aucun droit (toutes les règles passent par public.profils).
create or replace function prive.refuser_inscription_libre() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or new.email !~ '^[0-9a-f-]{36}@comptes\.amorce\.invalid$'
     or new.email_confirmed_at is null then
    raise exception 'inscription libre fermee';
  end if;
  return new;
end $$;
grant usage on schema prive to supabase_auth_admin;
create trigger refuser_inscription_libre before insert on auth.users
for each row execute function prive.refuser_inscription_libre();

-- Réveil : évite la mise en pause du projet gratuit, ne renvoie aucune donnée.
create or replace function public.reveil() returns text language sql stable set search_path = '' as $$ select 'ok'::text $$;
grant execute on function public.reveil() to anon;
grant select, insert, update, delete on public.profils, public.progres, public.reglages, public.journal to service_role;
