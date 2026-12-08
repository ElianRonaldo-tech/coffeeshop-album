-- ============================================================
-- Étape 2 : repas notés, plats ajoutés par les utilisateurs, photos.
-- À lancer après setup_complet.sql. Relançable sans risque.
-- ============================================================

-- 1. Profils : les anciens champs « coffeeshop » ne sont plus utilisés
alter table public.profiles drop constraint if exists profiles_favorite_type_chk;
alter table public.profiles drop constraint if exists profiles_favorite_form_chk;
alter table public.profiles drop constraint if exists profiles_experience_chk;

-- 2. Plats ajoutés par les utilisateurs (validés ensuite par l'admin)
create table if not exists public.user_dishes (
  id text primary key default ('U-' || left(replace(gen_random_uuid()::text, '-', ''), 10)),
  place_id text not null,
  name text not null check (char_length(name) between 2 and 80),
  category text not null default 'autre' check (char_length(category) <= 30),
  is_drink boolean not null default false,
  price numeric(6,2) check (price is null or (price >= 0 and price < 1000)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists user_dishes_place_idx on public.user_dishes (place_id);
create index if not exists user_dishes_created_by_idx on public.user_dishes (created_by);
alter table public.user_dishes enable row level security;
drop policy if exists "user_dishes: read" on public.user_dishes;
drop policy if exists "user_dishes: insert own" on public.user_dishes;
create policy "user_dishes: read" on public.user_dishes for select to anon, authenticated
  using (status <> 'rejected' or created_by = (select auth.uid()));
create policy "user_dishes: insert own" on public.user_dishes for insert to authenticated
  with check (created_by = (select auth.uid()) and status = 'pending');

-- 3. Repas (une visite dans un resto)
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id text not null,
  ambiance numeric(2,1) check (ambiance between 0.5 and 5 and ambiance * 2 = floor(ambiance * 2)),
  service numeric(2,1) check (service between 0.5 and 5 and service * 2 = floor(service * 2)),
  comment text check (char_length(comment) <= 2000),
  private_note text check (char_length(private_note) <= 1000),
  photo_path text check (char_length(photo_path) <= 300),
  anonymous boolean not null default false,
  verified boolean not null default false,       -- position à moins de 150 m du resto au moment de l'ajout
  distance_m integer check (distance_m >= 0),
  eaten_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists meals_user_idx on public.meals (user_id, eaten_at desc);
create index if not exists meals_place_idx on public.meals (place_id, eaten_at desc);
alter table public.meals enable row level security;
drop policy if exists "meals: read own" on public.meals;
drop policy if exists "meals: insert own" on public.meals;
drop policy if exists "meals: update own" on public.meals;
drop policy if exists "meals: delete own" on public.meals;
create policy "meals: read own" on public.meals for select to authenticated using (user_id = (select auth.uid()));
create policy "meals: insert own" on public.meals for insert to authenticated with check (user_id = (select auth.uid()));
create policy "meals: update own" on public.meals for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "meals: delete own" on public.meals for delete to authenticated using (user_id = (select auth.uid()));

-- 4. Ce qui a été mangé et bu pendant le repas (une ligne = une carte de l'album)
create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dish_id text not null,
  is_drink boolean not null default false,
  rating numeric(2,1) check (rating between 0.5 and 5 and rating * 2 = floor(rating * 2)),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (meal_id, dish_id)
);
create index if not exists meal_items_meal_idx on public.meal_items (meal_id);
create index if not exists meal_items_user_idx on public.meal_items (user_id, dish_id);
create index if not exists meal_items_dish_idx on public.meal_items (dish_id);
alter table public.meal_items enable row level security;
drop policy if exists "meal_items: read own" on public.meal_items;
drop policy if exists "meal_items: insert own" on public.meal_items;
drop policy if exists "meal_items: update own" on public.meal_items;
drop policy if exists "meal_items: delete own" on public.meal_items;
create policy "meal_items: read own" on public.meal_items for select to authenticated using (user_id = (select auth.uid()));
create policy "meal_items: insert own" on public.meal_items for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.meals m where m.id = meal_id and m.user_id = (select auth.uid())));
create policy "meal_items: update own" on public.meal_items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "meal_items: delete own" on public.meal_items for delete to authenticated using (user_id = (select auth.uid()));

-- 5. Photos des repas (bucket public en lecture, chacun écrit dans son dossier)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meal-photos', 'meal-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "meal-photos: upload own" on storage.objects;
drop policy if exists "meal-photos: delete own" on storage.objects;
create policy "meal-photos: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal-photos: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 6. Lecture publique : notes moyennes, avis d'un plat, avis d'un resto, album d'un profil
create or replace function public.dish_stats(p_dish_ids text[])
returns table (dish_id text, avg_rating numeric, n integer)
language sql stable security definer set search_path = '' as $$
  select i.dish_id, round(avg(i.rating), 1), count(*)::int
  from public.meal_items i where i.dish_id = any(p_dish_ids) and i.rating is not null
  group by i.dish_id;
$$;
grant execute on function public.dish_stats(text[]) to anon, authenticated;

create or replace function public.place_stats(p_place_id text)
returns table (meals integer, avg_ambiance numeric, avg_service numeric, avg_dishes numeric)
language sql stable security definer set search_path = '' as $$
  select count(distinct m.id)::int, round(avg(m.ambiance), 1), round(avg(m.service), 1),
         (select round(avg(i.rating), 1) from public.meal_items i join public.meals m2 on m2.id = i.meal_id where m2.place_id = p_place_id)
  from public.meals m where m.place_id = p_place_id;
$$;
grant execute on function public.place_stats(text) to anon, authenticated;

drop function if exists public.dish_reviews(text);
create function public.dish_reviews(p_dish_id text)
returns table (id uuid, rating numeric, comment text, photo_path text, verified boolean, pseudo text, avatar jsonb, eaten_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, i.rating, coalesce(i.comment, m.comment), m.photo_path, m.verified,
         case when m.anonymous then null else p.pseudo end,
         case when m.anonymous then null else p.avatar end, m.eaten_at
  from public.meal_items i join public.meals m on m.id = i.meal_id join public.profiles p on p.id = i.user_id
  where i.dish_id = p_dish_id and (i.rating is not null or coalesce(i.comment, m.comment) is not null)
  order by m.eaten_at desc limit 100;
$$;
grant execute on function public.dish_reviews(text) to anon, authenticated;

drop function if exists public.place_reviews(text);
create function public.place_reviews(p_place_id text)
returns table (id uuid, ambiance numeric, service numeric, comment text, photo_path text, verified boolean, pseudo text, avatar jsonb, eaten_at timestamptz, items jsonb)
language sql stable security definer set search_path = '' as $$
  select m.id, m.ambiance, m.service, m.comment, m.photo_path, m.verified,
         case when m.anonymous then null else p.pseudo end,
         case when m.anonymous then null else p.avatar end, m.eaten_at,
         coalesce((select jsonb_agg(jsonb_build_object('dish_id', i.dish_id, 'rating', i.rating)) from public.meal_items i where i.meal_id = m.id), '[]'::jsonb)
  from public.meals m join public.profiles p on p.id = m.user_id
  where m.place_id = p_place_id
  order by m.eaten_at desc limit 50;
$$;
grant execute on function public.place_reviews(text) to anon, authenticated;

drop function if exists public.get_public_album(text);
create function public.get_public_album(p_pseudo text)
returns table (product_id text, taste numeric, effect smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.dish_id, max(i.rating), null::smallint, max(i.created_at)
  from public.meal_items i join public.profiles p on p.id = i.user_id
  where lower(p.pseudo) = lower(p_pseudo) and p.album_public
  group by i.dish_id
  order by 4 desc;
$$;
grant execute on function public.get_public_album(text) to anon, authenticated;

-- 7. Vérification : tu dois voir « OK », 3 tables et 4 fonctions.
select case when count(distinct table_name) = 3 then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat,
       count(distinct table_name) as tables,
       (select count(*) from pg_proc where proname in ('dish_stats', 'place_stats', 'dish_reviews', 'place_reviews')) as fonctions
from information_schema.tables
where table_schema = 'public' and table_name in ('user_dishes', 'meals', 'meal_items');
