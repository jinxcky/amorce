-- Un compte ne peut naître que si la fonction Edge vient d'annoncer son adresse interne.
create table prive.laissez_passer (
  email text primary key,
  le timestamptz not null default now()
);
create or replace function public.srv_annoncer(p_email text) returns void
language sql security definer set search_path = '' as $$
  insert into prive.laissez_passer(email) values (p_email);
$$;
revoke all on function public.srv_annoncer(text) from public, anon, authenticated;
grant execute on function public.srv_annoncer(text) to service_role;

create or replace function prive.refuser_inscription_libre() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from prive.laissez_passer where email = new.email and le > now() - interval '1 minute';
  if not found then raise exception 'inscription libre fermee'; end if;
  return new;
end $$;
