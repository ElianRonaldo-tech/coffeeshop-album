-- ============================================================
-- Installation complète de la base (comptes, profil, avatar, carnet, avis).
-- Ce script peut être lancé autant de fois que tu veux : il ne casse rien
-- et complète ce qui manque.
-- ============================================================

-- 1. Profils
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 3 and 24 and pseudo ~ '^[A-Za-z0-9_.-]+$'),
  created_at timestamptz not null default now()
);
alter table public.profiles
  add column if not exists avatar jsonb,
  add column if not exists bio text,
  add column if not exists home_city text,
  add column if not exists country text,
  add column if not exists favorite_type text,
  add column if not exists favorite_form text,
  add column if not exists experience text,
  add column if not exists album_public boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.profiles drop constraint if exists profiles_bio_len;
alter table public.profiles add constraint profiles_bio_len check (char_length(bio) <= 280);
alter table public.profiles drop constraint if exists profiles_city_len;
alter table public.profiles add constraint profiles_city_len check (char_length(home_city) <= 60 and char_length(country) <= 60);
alter table public.profiles drop constraint if exists profiles_favorite_type_chk;
alter table public.profiles add constraint profiles_favorite_type_chk check (favorite_type in ('indica', 'sativa', 'hybrid', 'all'));
alter table public.profiles drop constraint if exists profiles_favorite_form_chk;
alter table public.profiles add constraint profiles_favorite_form_chk check (favorite_form in ('weed', 'hash', 'preroll', 'edible', 'extract', 'cbd'));
alter table public.profiles drop constraint if exists profiles_experience_chk;
alter table public.profiles add constraint profiles_experience_chk check (experience in ('curious', 'regular', 'connoisseur'));

alter table public.profiles enable row level security;
drop policy if exists "profiles: read own" on public.profiles;
drop policy if exists "profiles: public read" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: public read" on public.profiles for select to anon, authenticated using (true);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Création automatique du profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.pseudo_available(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where lower(pseudo) = lower(p));
$$;
grant execute on function public.pseudo_available(text) to anon, authenticated;

-- 3. Carnet (une ligne = une carte dans l'album)
create table if not exists public.tastings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id text not null,
  taste smallint check (taste between 1 and 5),
  effect smallint check (effect between 1 and 5),
  private_note text check (char_length(private_note) <= 1000),
  review text check (char_length(review) <= 2000),
  review_public boolean not null default false,
  anonymous boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index if not exists tastings_product_idx on public.tastings (product_id) where review_public;
alter table public.tastings enable row level security;
drop policy if exists "tastings: read own" on public.tastings;
drop policy if exists "tastings: insert own" on public.tastings;
drop policy if exists "tastings: update own" on public.tastings;
drop policy if exists "tastings: delete own" on public.tastings;
create policy "tastings: read own" on public.tastings for select to authenticated using ((select auth.uid()) = user_id);
create policy "tastings: insert own" on public.tastings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tastings: update own" on public.tastings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tastings: delete own" on public.tastings for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Avis publics et album public
drop function if exists public.get_reviews(text);
create function public.get_reviews(p_product_id text)
returns table (id uuid, product_id text, taste smallint, effect smallint, review text, pseudo text, avatar jsonb, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.id, t.product_id, t.taste, t.effect, t.review,
         case when t.anonymous then null else p.pseudo end,
         case when t.anonymous then null else p.avatar end,
         t.created_at
  from public.tastings t join public.profiles p on p.id = t.user_id
  where t.product_id = p_product_id and t.review_public and t.review is not null
  order by t.created_at desc limit 100;
$$;
grant execute on function public.get_reviews(text) to anon, authenticated;

drop function if exists public.get_public_album(text);
create function public.get_public_album(p_pseudo text)
returns table (product_id text, taste smallint, effect smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.product_id, t.taste, t.effect, t.created_at
  from public.tastings t join public.profiles p on p.id = t.user_id
  where lower(p.pseudo) = lower(p_pseudo) and p.album_public
  order by t.created_at desc;
$$;
grant execute on function public.get_public_album(text) to anon, authenticated;

-- 5. Profils manquants pour les comptes déjà créés (pseudo provisoire)
insert into public.profiles (id, pseudo)
select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'pseudo', ''), 'explorer_' || left(replace(u.id::text, '-', ''), 8))
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict do nothing;

-- 6. Vérification : tu dois voir une ligne "OK" avec 2 tables et 4 fonctions.
select case when count(distinct table_name) = 2 then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat,
       count(distinct table_name) as tables,
       (select count(*) from pg_proc where proname in ('handle_new_user', 'pseudo_available', 'get_reviews', 'get_public_album')) as fonctions
from information_schema.tables
where table_schema = 'public' and table_name in ('profiles', 'tastings');
