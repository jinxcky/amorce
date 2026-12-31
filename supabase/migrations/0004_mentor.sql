-- Mentor IA : fermé tant que le parent ne l'ouvre pas. Trente questions par jour et par élève, effacées après trente jours.
create table public.echanges (
  id uuid primary key default gen_random_uuid(),
  eleve_id uuid not null references public.profils(id) on delete cascade,
  le timestamptz not null default now(),
  cible text not null check (length(cible) between 1 and 120),
  question text not null check (length(question) between 1 and 400),
  reponse text check (length(reponse) <= 2000)
);
create index echanges_eleve on public.echanges(eleve_id, le desc);
create index echanges_date on public.echanges(le);
alter table public.echanges enable row level security;
revoke all on public.echanges from anon, authenticated;
grant select, delete on public.echanges to authenticated;
grant select, insert, update, delete on public.echanges to service_role;
create policy echanges_lecture on public.echanges for select to authenticated
  using (eleve_id = (select auth.uid()) or eleve_id in (select id from public.profils where parent_id = (select auth.uid())));
create policy echanges_effacer on public.echanges for delete to authenticated
  using (eleve_id in (select id from public.profils where parent_id = (select auth.uid())));

create or replace function public.mentor_demander(p_cible text, p_question text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := auth.uid(); v uuid;
begin
  if not exists (select 1 from public.profils p join public.reglages r on r.eleve_id = p.id where p.id = v_id and p.role = 'eleve' and r.valeur->'mentor' = 'true'::jsonb) then
    raise exception 'mentor ferme' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('mentor'));
  if (select count(*) from public.echanges where eleve_id = v_id and le > now() - interval '1 day') >= 30
     or (select count(*) from public.echanges where le > now() - interval '1 day') >= 200 then
    raise exception 'assez de questions pour aujourd''hui' using errcode = '54000';
  end if;
  insert into public.echanges(eleve_id, cible, question) values (v_id, p_cible, p_question) returning id into v;
  return v;
end $$;
-- Sans réponse, la question est retirée : une panne ne coûte rien à l'élève.
create or replace function public.mentor_repondre(p_id uuid, p_reponse text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_reponse is null then delete from public.echanges where id = p_id and eleve_id = auth.uid() and reponse is null;
  else update public.echanges set reponse = left(p_reponse, 2000) where id = p_id and eleve_id = auth.uid() and reponse is null and le > now() - interval '3 minutes'; end if;
end $$;
revoke all on function public.mentor_demander(text,text), public.mentor_repondre(uuid,text) from public, anon;
grant execute on function public.mentor_demander(text,text), public.mentor_repondre(uuid,text) to authenticated;
select cron.schedule('mentor-oubli', '37 2 * * *', $$delete from public.echanges where le < now() - interval '30 days'$$);
