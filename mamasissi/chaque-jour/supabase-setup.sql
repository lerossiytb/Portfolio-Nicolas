-- Calendrier de Mama Sissi : einmal im Supabase "SQL Editor" einfügen und "Run" drücken.
-- VORHER: unten bei FAMILIEN-CODE euren gemeinsamen Code eintragen (zwischen den ' ').

-- 1) Tabelle für die Bilder
create table if not exists public.photos (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day date not null,
  path text not null,
  kind text not null default 'image' check (kind in ('image','video')),
  author text,
  message text
);
alter table public.photos enable row level security;
drop policy if exists "alle lesen" on public.photos;
create policy "alle lesen" on public.photos for select to anon, authenticated using (true);

-- 2) Familien-Code (niemand kann ihn von aussen lesen)
create table if not exists public.familien_code (code text primary key);
alter table public.familien_code enable row level security;
delete from public.familien_code;
insert into public.familien_code values ('FAMILIEN-CODE');

-- 3) Funktionen: Code prüfen, Bild eintragen, Bild entfernen
create or replace function public.check_code(p_code text) returns boolean
language sql security definer set search_path = public as $$
  select exists (select 1 from familien_code where code = p_code);
$$;

create or replace function public.add_photo(p_code text, p_day date, p_path text, p_kind text, p_author text, p_message text)
returns bigint language plpgsql security definer set search_path = public as $$
declare new_id bigint;
begin
  if not exists (select 1 from familien_code where code = p_code) then raise exception 'falscher Code'; end if;
  insert into photos (day, path, kind, author, message)
  values (p_day, p_path, p_kind, left(p_author, 40), nullif(left(p_message, 400), ''))
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.delete_photo(p_code text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from familien_code where code = p_code) then raise exception 'falscher Code'; end if;
  delete from photos where id = p_id;
end $$;

grant execute on function public.check_code(text) to anon;
grant execute on function public.add_photo(text, date, text, text, text, text) to anon;
grant execute on function public.delete_photo(text, bigint) to anon;

-- 4) Speicher für Bilder und Videos (öffentlich lesbar, max. 50 MB pro Datei)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sissi', 'sissi', true, 52428800, array['image/*','video/*'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['image/*','video/*'];

drop policy if exists "sissi hochladen" on storage.objects;
create policy "sissi hochladen" on storage.objects for insert to anon, authenticated with check (bucket_id = 'sissi');
