-- ============================================================
-- Étape 3 : social (abonnements, comptes privés, fil, likes, commentaires, photo de profil).
-- À lancer seul, après etape2_repas.sql. Relançable sans risque.
-- ============================================================

-- 1. Profils : compte privé et photo
alter table public.profiles
  add column if not exists is_private boolean not null default false,
  add column if not exists photo_path text;

-- 2. Abonnements (accepté tout de suite si le compte est public, sinon en attente)
create table if not exists public.follows (
  follower_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  followee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows (followee_id, status);
alter table public.follows enable row level security;
drop policy if exists "follows: read mine" on public.follows;
drop policy if exists "follows: follow" on public.follows;
drop policy if exists "follows: accept" on public.follows;
drop policy if exists "follows: remove" on public.follows;
create policy "follows: read mine" on public.follows for select to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));
create policy "follows: follow" on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));
create policy "follows: accept" on public.follows for update to authenticated
  using (followee_id = (select auth.uid())) with check (followee_id = (select auth.uid()));
create policy "follows: remove" on public.follows for delete to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));

create or replace function public.follows_set_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := case when (select is_private from public.profiles where id = new.followee_id) then 'pending' else 'accepted' end;
  end if;
  return new;
end; $$;
drop trigger if exists follows_status on public.follows;
create trigger follows_status before insert on public.follows for each row execute function public.follows_set_status();

-- Qui peut voir les repas de qui
create or replace function public.can_see(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_owner = auth.uid()
      or not coalesce((select is_private from public.profiles where id = p_owner), false)
      or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = p_owner and f.status = 'accepted');
$$;

create or replace function public.meal_visible(p_meal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.meals m where m.id = p_meal and not m.anonymous and public.can_see(m.user_id));
$$;

-- 3. Likes et commentaires
create table if not exists public.meal_likes (
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (meal_id, user_id)
);
create index if not exists meal_likes_user_idx on public.meal_likes (user_id);
alter table public.meal_likes enable row level security;
drop policy if exists "likes: read" on public.meal_likes;
drop policy if exists "likes: add" on public.meal_likes;
drop policy if exists "likes: remove" on public.meal_likes;
create policy "likes: read" on public.meal_likes for select to authenticated using (public.meal_visible(meal_id));
create policy "likes: add" on public.meal_likes for insert to authenticated
  with check (user_id = (select auth.uid()) and public.meal_visible(meal_id));
create policy "likes: remove" on public.meal_likes for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.meal_comments (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists meal_comments_meal_idx on public.meal_comments (meal_id, created_at);
create index if not exists meal_comments_user_idx on public.meal_comments (user_id);
alter table public.meal_comments enable row level security;
drop policy if exists "comments: read" on public.meal_comments;
drop policy if exists "comments: add" on public.meal_comments;
drop policy if exists "comments: remove" on public.meal_comments;
create policy "comments: read" on public.meal_comments for select to authenticated using (public.meal_visible(meal_id));
create policy "comments: add" on public.meal_comments for insert to authenticated
  with check (user_id = (select auth.uid()) and public.meal_visible(meal_id));
create policy "comments: remove" on public.meal_comments for delete to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.meals m where m.id = meal_id and m.user_id = (select auth.uid())));

-- 4. Photos de profil
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists "avatars: upload own" on storage.objects;
drop policy if exists "avatars: update own" on storage.objects;
drop policy if exists "avatars: delete own" on storage.objects;
create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 5. Fil d'actu : mes repas et ceux des gens que je suis (jamais la note perso)
drop function if exists public.feed(timestamptz, integer);
create function public.feed(p_before timestamptz default null, p_limit integer default 20)
returns table (id uuid, user_id uuid, pseudo text, avatar jsonb, photo text, place_id text, ambiance numeric, service numeric,
  comment text, meal_photo text, verified boolean, eaten_at timestamptz, items jsonb, likes integer, liked boolean, comments integer)
language sql stable security definer set search_path = '' as $$
  select m.id, m.user_id, p.pseudo, p.avatar, p.photo_path, m.place_id, m.ambiance, m.service, m.comment, m.photo_path, m.verified, m.eaten_at,
    coalesce((select jsonb_agg(jsonb_build_object('dish_id', i.dish_id, 'rating', i.rating) order by i.created_at) from public.meal_items i where i.meal_id = m.id), '[]'),
    (select count(*)::int from public.meal_likes l where l.meal_id = m.id),
    exists (select 1 from public.meal_likes l where l.meal_id = m.id and l.user_id = auth.uid()),
    (select count(*)::int from public.meal_comments c where c.meal_id = m.id)
  from public.meals m join public.profiles p on p.id = m.user_id
  where (m.user_id = auth.uid()
         or (not m.anonymous and exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = m.user_id and f.status = 'accepted')))
    and (p_before is null or m.eaten_at < p_before)
  order by m.eaten_at desc
  limit least(p_limit, 50);
$$;
grant execute on function public.feed(timestamptz, integer) to authenticated;

-- 6. Repas d'un profil (grille du profil), si on a le droit de les voir
drop function if exists public.profile_meals(text);
create function public.profile_meals(p_pseudo text)
returns table (id uuid, place_id text, meal_photo text, eaten_at timestamptz, items jsonb, likes integer)
language sql stable security definer set search_path = '' as $$
  select m.id, m.place_id, m.photo_path, m.eaten_at,
    coalesce((select jsonb_agg(jsonb_build_object('dish_id', i.dish_id, 'rating', i.rating)) from public.meal_items i where i.meal_id = m.id), '[]'),
    (select count(*)::int from public.meal_likes l where l.meal_id = m.id)
  from public.meals m join public.profiles p on p.id = m.user_id
  where lower(p.pseudo) = lower(p_pseudo) and not m.anonymous and public.can_see(p.id)
  order by m.eaten_at desc limit 200;
$$;
grant execute on function public.profile_meals(text) to anon, authenticated;

-- 7. Compteurs et lien avec un profil
drop function if exists public.profile_summary(text);
create function public.profile_summary(p_pseudo text)
returns table (id uuid, followers integer, following integer, meals integer, dishes integer, my_status text, follows_me boolean, can_see boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,
    (select count(*)::int from public.follows f where f.followee_id = p.id and f.status = 'accepted'),
    (select count(*)::int from public.follows f where f.follower_id = p.id and f.status = 'accepted'),
    (select count(*)::int from public.meals m where m.user_id = p.id and not m.anonymous),
    (select count(distinct i.dish_id)::int from public.meal_items i where i.user_id = p.id),
    (select f.status from public.follows f where f.follower_id = auth.uid() and f.followee_id = p.id),
    exists (select 1 from public.follows f where f.follower_id = p.id and f.followee_id = auth.uid() and f.status = 'accepted'),
    public.can_see(p.id)
  from public.profiles p where lower(p.pseudo) = lower(p_pseudo);
$$;
grant execute on function public.profile_summary(text) to anon, authenticated;

-- Demandes d'abonnement reçues (pour les comptes privés)
drop function if exists public.follow_requests();
create function public.follow_requests()
returns table (follower_id uuid, pseudo text, avatar jsonb, photo text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.follower_id, p.pseudo, p.avatar, p.photo_path, f.created_at
  from public.follows f join public.profiles p on p.id = f.follower_id
  where f.followee_id = auth.uid() and f.status = 'pending' order by f.created_at desc;
$$;
grant execute on function public.follow_requests() to authenticated;

-- Commentaires d'un repas avec leur auteur
drop function if exists public.meal_comments_list(uuid);
create function public.meal_comments_list(p_meal uuid)
returns table (id uuid, user_id uuid, pseudo text, avatar jsonb, photo text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.user_id, p.pseudo, p.avatar, p.photo_path, c.body, c.created_at
  from public.meal_comments c join public.profiles p on p.id = c.user_id
  where c.meal_id = p_meal and (public.meal_visible(p_meal) or exists (select 1 from public.meals m where m.id = p_meal and m.user_id = auth.uid()))
  order by c.created_at;
$$;
grant execute on function public.meal_comments_list(uuid) to authenticated;

-- Recherche de membres par pseudo
drop function if exists public.search_people(text);
create function public.search_people(p_q text)
returns table (pseudo text, avatar jsonb, photo text, is_private boolean)
language sql stable security definer set search_path = '' as $$
  select p.pseudo, p.avatar, p.photo_path, p.is_private from public.profiles p
  where char_length(p_q) >= 2 and p.pseudo ilike '%' || replace(replace(p_q, '%', ''), '_', '\_') || '%'
  order by char_length(p.pseudo) limit 20;
$$;
grant execute on function public.search_people(text) to authenticated;

-- 8. Vérification : tu dois voir « OK », 3 tables et 7 fonctions.
select case when count(distinct table_name) = 3 then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat,
       count(distinct table_name) as tables,
       (select count(*) from pg_proc where proname in ('feed', 'profile_meals', 'profile_summary', 'follow_requests', 'meal_comments_list', 'search_people', 'can_see')) as fonctions
from information_schema.tables
where table_schema = 'public' and table_name in ('follows', 'meal_likes', 'meal_comments');
