-- ============================================================
-- TOUT-EN-UN (matin du 9 déc.) : messages, favoris, classement, notifications + démo influenceur.
-- À coller SEUL dans le SQL Editor de Supabase, puis Run. Relançable sans risque. Nécessite etape2_repas.sql déjà lancé.
-- ============================================================

-- >>>>> etape3_social.sql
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

-- >>>>> etape4_messages.sql
-- ============================================================
-- Étape 4 : messages privés. À lancer seul, après etape3_social.sql. Relançable sans risque.
-- Règle : on peut écrire à quelqu'un si son compte est public, ou si l'un des deux suit l'autre.
-- ============================================================

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  dish_id text,                              -- plat partagé dans le message (facultatif)
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
create index if not exists messages_pair_idx on public.messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at desc);
create index if not exists messages_recipient_idx on public.messages (recipient_id, read_at);
create index if not exists messages_sender_idx on public.messages (sender_id);
alter table public.messages enable row level security;

create or replace function public.can_message(p_to uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not coalesce((select is_private from public.profiles where id = p_to), false)
      or exists (select 1 from public.follows f where f.status = 'accepted'
                 and ((f.follower_id = auth.uid() and f.followee_id = p_to) or (f.follower_id = p_to and f.followee_id = auth.uid())));
$$;

drop policy if exists "messages: read mine" on public.messages;
drop policy if exists "messages: send" on public.messages;
drop policy if exists "messages: mark read" on public.messages;
create policy "messages: read mine" on public.messages for select to authenticated
  using ((select auth.uid()) in (sender_id, recipient_id));
create policy "messages: send" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and public.can_message(recipient_id));
create policy "messages: mark read" on public.messages for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));

-- Liste des conversations : dernier message et nombre de non-lus
drop function if exists public.conversations();
create function public.conversations()
returns table (other_id uuid, pseudo text, avatar jsonb, photo text, last_body text, last_at timestamptz, last_mine boolean, unread integer)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end as other, m.*
    from public.messages m where auth.uid() in (m.sender_id, m.recipient_id)
  ), last as (
    select distinct on (other) other, body, created_at, sender_id = auth.uid() as mine from mine order by other, created_at desc
  )
  select l.other, p.pseudo, p.avatar, p.photo_path, l.body, l.created_at, l.mine,
    (select count(*)::int from mine x where x.other = l.other and x.recipient_id = auth.uid() and x.read_at is null)
  from last l join public.profiles p on p.id = l.other
  order by l.created_at desc limit 100;
$$;
grant execute on function public.conversations() to authenticated;

-- Une discussion avec quelqu'un (et marque ses messages comme lus)
drop function if exists public.chat_with(text);
create function public.chat_with(p_pseudo text)
returns table (id uuid, mine boolean, body text, dish_id text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare v_other uuid;
begin
  select pr.id into v_other from public.profiles pr where lower(pr.pseudo) = lower(p_pseudo);
  if v_other is null then return; end if;
  update public.messages set read_at = now() where recipient_id = auth.uid() and sender_id = v_other and read_at is null;
  return query
    select m.id, m.sender_id = auth.uid(), m.body, m.dish_id, m.created_at from public.messages m
    where (m.sender_id = auth.uid() and m.recipient_id = v_other) or (m.sender_id = v_other and m.recipient_id = auth.uid())
    order by m.created_at desc limit 200;
end; $$;
grant execute on function public.chat_with(text) to authenticated;

create or replace function public.unread_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.messages where recipient_id = auth.uid() and read_at is null;
$$;
grant execute on function public.unread_count() to authenticated;

-- Vérification : tu dois voir « OK ».
select case when exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'messages')
  and (select count(*) from pg_proc where proname in ('conversations', 'chat_with', 'unread_count', 'can_message')) = 4
  then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat;

-- >>>>> etape5_favoris.sql
-- ============================================================
-- Étape 5 : restos favoris et « Recommandations d'amis ». À lancer seul, après etape3_social.sql. Relançable sans risque.
-- Chacun met des restos en favoris (cœur). Le filtre de la carte montre les favoris des gens que tu suis.
-- ============================================================

create table if not exists public.place_favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id text not null check (char_length(place_id) <= 40),
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists place_favorites_place_idx on public.place_favorites (place_id);
alter table public.place_favorites enable row level security;

drop policy if exists "favorites: read mine" on public.place_favorites;
drop policy if exists "favorites: add mine" on public.place_favorites;
drop policy if exists "favorites: remove mine" on public.place_favorites;
create policy "favorites: read mine" on public.place_favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "favorites: add mine" on public.place_favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "favorites: remove mine" on public.place_favorites for delete to authenticated
  using (user_id = (select auth.uid()));

-- Favoris des gens que je suis (abonnement accepté) : un resto par ligne, avec qui l'a aimé.
drop function if exists public.friends_favorites();
create function public.friends_favorites()
returns table (place_id text, friends integer, pseudos text[])
language sql stable security definer set search_path = '' as $$
  select f.place_id, count(*)::int, (array_agg(p.pseudo order by f.created_at desc))[1:3]
  from public.follows fo
  join public.place_favorites f on f.user_id = fo.followee_id
  join public.profiles p on p.id = f.user_id
  where fo.follower_id = auth.uid() and fo.status = 'accepted'
  group by f.place_id
  order by count(*) desc;
$$;
grant execute on function public.friends_favorites() to authenticated;

-- Vérification : tu dois voir « OK ».
select case when to_regclass('public.place_favorites') is not null
  and exists (select 1 from pg_proc where proname = 'friends_favorites') then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat;

-- >>>>> etape6_classements_notifs.sql
-- ============================================================
-- Étape 6 : classement entre amis, plat de la semaine, notifications. À lancer seul, après etape4_messages.sql. Relançable.
-- ============================================================

-- 1. Classement des plus gros mangeurs : moi + les gens que je suis, sur 7 jours, 30 jours ou tout le temps
drop function if exists public.friends_leaderboard(integer);
create function public.friends_leaderboard(p_days integer default 7)
returns table (user_id uuid, pseudo text, avatar jsonb, photo text, meals integer, dishes integer, places integer, me boolean)
language sql stable security definer set search_path = '' as $$
  with circle as (
    select auth.uid() as id
    union select followee_id from public.follows where follower_id = auth.uid() and status = 'accepted'
  )
  select p.id, p.pseudo, p.avatar, p.photo_path,
    count(distinct m.id)::int, count(distinct i.dish_id)::int, count(distinct m.place_id)::int, p.id = auth.uid()
  from circle c
  join public.profiles p on p.id = c.id
  left join public.meals m on m.user_id = p.id and (p_days is null or p_days <= 0 or m.eaten_at > now() - make_interval(days => p_days))
  left join public.meal_items i on i.meal_id = m.id
  group by p.id
  order by 5 desc, 6 desc, p.pseudo
  limit 50;
$$;
grant execute on function public.friends_leaderboard(integer) to authenticated;

-- 2. Plats de la semaine : les mieux notés sur 7 jours (au moins 2 notes), pour toute la communauté
drop function if exists public.dishes_of_week();
create function public.dishes_of_week()
returns table (dish_id text, avg_rating numeric, ratings integer)
language sql stable security definer set search_path = '' as $$
  select i.dish_id, round(avg(i.rating), 2), count(*)::int
  from public.meal_items i join public.meals m on m.id = i.meal_id
  where i.rating is not null and m.eaten_at > now() - interval '7 days' and not m.anonymous
  group by i.dish_id having count(*) >= 2
  order by avg(i.rating) desc, count(*) desc
  limit 10;
$$;
grant execute on function public.dishes_of_week() to anon, authenticated;

-- 3. Notifications : miams et commentaires sur mes repas, nouveaux abonnés et demandes
alter table public.profiles add column if not exists notifs_seen_at timestamptz not null default now();

drop function if exists public.notifications();
create function public.notifications()
returns table (kind text, pseudo text, avatar jsonb, photo text, meal_id uuid, meal_photo text, dish_id text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  (select 'like', p.pseudo, p.avatar, p.photo_path, m.id, m.photo_path,
     (select i.dish_id from public.meal_items i where i.meal_id = m.id limit 1), null::text, l.created_at
   from public.meal_likes l join public.meals m on m.id = l.meal_id join public.profiles p on p.id = l.user_id
   where m.user_id = auth.uid() and l.user_id <> auth.uid()
   order by l.created_at desc limit 60)
  union all
  (select 'comment', p.pseudo, p.avatar, p.photo_path, m.id, m.photo_path,
     (select i.dish_id from public.meal_items i where i.meal_id = m.id limit 1), c.body, c.created_at
   from public.meal_comments c join public.meals m on m.id = c.meal_id join public.profiles p on p.id = c.user_id
   where m.user_id = auth.uid() and c.user_id <> auth.uid()
   order by c.created_at desc limit 40)
  union all
  (select case when f.status = 'pending' then 'request' else 'follow' end, p.pseudo, p.avatar, p.photo_path, null, null, null, null, f.created_at
   from public.follows f join public.profiles p on p.id = f.follower_id
   where f.followee_id = auth.uid()
   order by f.created_at desc limit 40)
  order by 9 desc limit 100;
$$;
grant execute on function public.notifications() to authenticated;

drop function if exists public.notifications_unread();
create function public.notifications_unread() returns integer
language sql stable security definer set search_path = '' as $$
  with seen as (select coalesce((select notifs_seen_at from public.profiles where id = auth.uid()), now()) as t)
  select ((select count(*) from public.meal_likes l join public.meals m on m.id = l.meal_id, seen where m.user_id = auth.uid() and l.user_id <> auth.uid() and l.created_at > seen.t)
        + (select count(*) from public.meal_comments c join public.meals m on m.id = c.meal_id, seen where m.user_id = auth.uid() and c.user_id <> auth.uid() and c.created_at > seen.t)
        + (select count(*) from public.follows f, seen where f.followee_id = auth.uid() and f.created_at > seen.t))::int;
$$;
grant execute on function public.notifications_unread() to authenticated;

drop function if exists public.notifications_seen();
create function public.notifications_seen() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set notifs_seen_at = now() where id = auth.uid();
$$;
grant execute on function public.notifications_seen() to authenticated;

-- Pour la démo : les notifications des 2 derniers jours apparaissent comme non lues
update public.profiles set notifs_seen_at = now() - interval '2 days';

-- Vérification : tu dois voir « OK ».
select case when (select count(*) from pg_proc where proname in ('friends_leaderboard', 'dishes_of_week', 'notifications', 'notifications_unread', 'notifications_seen')) = 5
  then 'OK' else 'MANQUE QUELQUE CHOSE' end as resultat;

-- >>>>> demo_influenceur.sql
-- ============================================================
-- DÉMO « influenceur » : à lancer seul, après etape4_messages.sql.
-- Crée 540 comptes fictifs (e-mails en @demo.invalid, impossibles à utiliser pour se connecter) :
-- 40 « amis » avec des repas variés, 500 abonnés de plus, des miams, des commentaires et des messages.
-- TON compte (et tout compte réel déjà créé) reçoit ces abonnés et suit les 40 amis.
-- Tout s'efface avec demo_suppression.sql. Relancer ce fichier remplace la démo précédente.
-- ============================================================

alter table public.profiles add column if not exists is_demo boolean not null default false;
alter table public.meals add column if not exists is_demo boolean not null default false;

-- Efface une éventuelle démo précédente
delete from public.meals where is_demo;
delete from auth.users where email like '%@demo.invalid';

do $$
declare
  pseudos text[] := array['lea.gourmand','lucas_eats','emma_food','hugo.miam','chloe.lille','nathan.miam','ines.miam','louis.miam','jade_food','adam_eats','manon.gourmand','yanis.lille','sarah.miam','mehdi_eats','camille.gourmand','theo_eats','lina.miam','noah.gourmand','zoe_food','enzo.miam','anais.gourmand','rayan.lille','clara.gourmand','karim.gourmand','maeva_food','sofiane_food','julie_eats','bilal_eats','oceane.miam','axel.gourmand','lou.lille','ilyes_food','eva_food','samy_eats','alice.miam','malik.gourmand','romane.lille','kenza_food','tom_food','nora.gourmand','kenza_tacos','karim.lille','chloe_tacos27','ilyes.burger','anais_wazemmes','axel_food24','theo.lille','samy_wazemmes','oceane59','manon_5963','julie','chloe_59','anais_food','tom_wazemmes','axel.lille','noah_wazemmes','chloe','enzo.burger','clara','clara_eats','ilyes37','jade6251','ilyes.lille52','malik59','bilal.gourmand','julie_food','maeva.miam23','adam.miam','lea_wazemmes','yanis5919','julie.vieuxlille73','anais_eats','eva_tacos','hugo_wazemmes','malik.frites51','ines_wazemmes','hugo.miam27','oceane_eats77','hugo.lille20','alice.lille','nora27','nora.frites33','clara_tacos16','louis.gourmand60','lou_wazemmes19','ines6234','lou.gourmand','samy68','karim_eats','lucas_59','nathan62','samy_food','clara_5970','nora_59','sarah_5952','camille.miam','clara624','noah_wazemmes89','tom_food93','clara_food14','camille_wazemmes27','lou_tacos','nora.gourmand84','clara_59','louis.frites','sarah_wazemmes','bilal_59','nathan_59','sofiane_wazemmes11','manon_eats','axel_59','lou.burger','adam.vieuxlille','lucas','ines.vieuxlille','jade.frites','sarah.gourmand','lucas5965','theo_59','lina.vieuxlille17','hugo6259','kenza.gourmand','julie.gourmand','eva_eats','samy.vieuxlille57','yanis_tacos20','yanis_eats93','louis.vieuxlille88','samy.vieuxlille','ines.vieuxlille25','noah','eva_wazemmes','chloe_wazemmes65','tom.vieuxlille36','oceane.vieuxlille','lou.vieuxlille','samy59','sarah.gourmand54','louis.frites10','theo.frites86','enzo_5920','karim_eats18','axel.miam','ines.frites','manon.burger','manon6266','sofiane_food46','anais.lille','lucas_food','oceane6243','samy_tacos9','louis_5914','nathan5924','noah_5955','lina.frites66','romane_wazemmes','nathan5989','yanis.frites','lina.lille','camille.lille16','axel71','julie59','emma.vieuxlille','louis_eats24','sarah59','samy_5958','eva.burger45','lucas593','eva.vieuxlille','eva_wazemmes58','ines.burger','bilal.burger51','eva59','camille_food91','hugo.gourmand10','lina.frites11','maeva.gourmand','zoe_tacos38','emma_wazemmes35','oceane43','malik_food40','mehdi_food43','maeva.lille65','lea.lille12','adam.frites','sofiane81','camille.lille','samy.gourmand','tom.frites','ilyes_eats80','adam','eva.burger90','lucas.gourmand','camille.lille18','karim.lille58','malik','alice.burger34','eva.vieuxlille68','chloe62','lina_5934','theo62','camille62','axel_wazemmes','chloe_wazemmes','zoe_5981','sarah.lille','rayan59','enzo_tacos','lea_wazemmes35','ines6263','zoe62','axel_wazemmes16','malik.miam11','lou10','maeva.miam','mehdi.lille','adam62','karim.miam63','sofiane63','oceane.frites19','julie_food16','rayan44','sofiane.lille','sarah6295','zoe5951','karim.frites','hugo5985','zoe.burger','theo5941','sarah_5955','sofiane.vieuxlille','nathan','julie_wazemmes','jade.burger','ilyes','malik_eats54','rayan5995','lina.frites','enzo_wazemmes','sofiane.lille21','chloe.miam','ilyes.vieuxlille43','oceane.frites25','theo.lille72','nathan_food34','romane.miam','julie.frites68','mehdi.frites97','hugo_wazemmes47','mehdi.lille32','maeva.frites','bilal59','lucas_eats91','lou_tacos10','sofiane.gourmand','axel_wazemmes14','camille_eats88','ines.gourmand','emma','camille_tacos','enzo_eats','samy.burger98','louis.lille68','kenza.miam29','tom39','axel59','theo_wazemmes','malik.miam53','enzo64','julie.lille86','bilal_food5','rayan6288','sofiane.miam38','eva.lille26','enzo_59','camille_wazemmes98','zoe.lille','ilyes_tacos29','ilyes.frites','hugo_tacos51','hugo.miam77','adam.frites8','yanis.frites92','anais6211','manon_food84','samy6240','maeva.gourmand43','oceane_eats11','noah.lille16','malik_5946','enzo.gourmand','sarah_food','oceane.miam95','lou','sofiane60','tom_food43','nora92','anais5993','tom_59','axel_5933','bilal.gourmand64','yanis','adam_tacos41','axel_food','tom.lille','sofiane_5953','chloe.burger71','alice_food55','ines.lille11','mehdi.lille91','oceane_eats54','axel_tacos','louis_59','zoe59','karim59','sarah_wazemmes32','theo_eats75','sarah_food33','theo.vieuxlille','ines.burger5','ines30','oceane_food38','camille.lille77','kenza.miam','karim.vieuxlille','oceane_tacos86','lea.lille','nora_food48','rayan_eats33','emma_tacos','mehdi.gourmand42','julie.burger80','enzo.lille64','malik_wazemmes13','sofiane.burger','sofiane6237','enzo.frites','enzo62','clara.frites99','karim.burger94','sofiane.miam','bilal_eats12','sofiane_tacos','axel_592','hugo.vieuxlille51','nathan_tacos','karim62','adam_food67','manon.lille63','sarah596','lou_food82','maeva.lille','nora62','camille_tacos26','lou_eats','emma.frites','manon.frites20','sarah','emma.burger','enzo.burger75','theo.frites48','oceane.vieuxlille3','lea_tacos','axel.miam80','axel.gourmand61','sofiane.lille46','bilal_food57','emma.burger94','anais_59','maeva.burger','jade','louis.miam63','zoe_59','nora_5942','nora59','axel_eats62','mehdi_tacos65','theo_food26','yanis.frites36','anais.frites34','karim.gourmand67','kenza62','ines59','sofiane62','romane_eats98','nathan_wazemmes79','hugo59','lina59','kenza.burger','lea6220','zoe_tacos','julie.vieuxlille7','jade_wazemmes84','emma73','clara5946','alice.miam39','kenza_eats80','lou_eats32','adam_wazemmes82','adam.gourmand','noah.frites','lea','malik_food','kenza_wazemmes','samy6222','lea4','sofiane_eats8','ines','sarah_eats67','tom.burger','eva5981','hugo62','alice56','oceane_eats14','louis_food','lina6282','malik.burger67','lea_eats31','sarah_eats','anais.miam','rayan_tacos81','alice_wazemmes68','lea.gourmand93','mehdi.frites','chloe_tacos','adam14','nora_eats19','lucas89','emma626','chloe.gourmand','karim.miam','alice.burger97','maeva.lille27','louis97','nathan.gourmand','zoe_wazemmes13','mehdi5955','lina37','nora6253','lucas.frites','ines_food7','alice_tacos12','romane.gourmand56','lea.vieuxlille98','hugo13','ilyes62','yanis_wazemmes','manon59','camille_wazemmes82','nathan_wazemmes','malik_5942','clara.lille51','nathan.frites','lucas_food34','bilal.vieuxlille','maeva.burger59','jade.vieuxlille','tom.burger75','anais.vieuxlille58','malik6260','oceane62','kenza.miam60','theo.vieuxlille39','nora_eats','theo6267','clara_eats25','lina62','manon.burger50','enzo.frites14','ines5950','axel56','camille.vieuxlille','zoe_wazemmes33','tom6295','theo.gourmand74','camille.burger','kenza.gourmand24','louis_wazemmes34','ines.frites52','lou_wazemmes53','samy.burger','yanis.burger2','maeva.gourmand14','emma59','manon62','sarah.vieuxlille74','axel.vieuxlille61','eva','karim.vieuxlille95','louis62','clara.burger36','maeva.frites10','julie.frites','clara_tacos29','enzo6268','camille_59','axel.miam9','clara.burger','malik.burger61','noah6233','bilal.burger1','noah_food39','anais_wazemmes80','nathan.burger','adam59','hugo.lille','samy.gourmand75','lea.burger10','kenza_eats','yanis_5920','manon_tacos','tom_5971','enzo.miam28','samy.lille','oceane.burger','malik.lille30','jade_wazemmes8','lou_wazemmes','ilyes.miam70','tom.gourmand','manon.gourmand90','axel_food87','chloe_eats','rayan_59','eva_wazemmes19','emma.miam','jade_food85','karim_food68','malik_59','zoe.frites33','mehdi.burger16','rayan.miam39','jade_tacos','sofiane596','tom.burger6','axel.burger','julie_5984','lea_food','jade_5991','lina.gourmand54'];
  opts text[][] := array[array['w42478977','PL-00001'],array['w42478977','PL-00002'],array['w42478977','PL-00003'],array['w42478977','PL-00004'],array['w42478977','PL-00005'],array['w42478977','PL-00006'],array['w42478977','PL-00007'],array['w42478977','PL-00008'],array['w42478977','PL-00009'],array['w42478977','PL-00010'],array['w42478977','PL-00011'],array['w42478977','PL-00012'],array['w42478977','PL-00013'],array['n7444485005','PL-00018'],array['n7444485005','PL-00019'],array['n7444485005','PL-00020'],array['n7444485005','PL-00021'],array['n7444485005','PL-00022'],array['n7444485005','PL-00027'],array['n7444485005','PL-00028'],array['n8464276960','PL-00029'],array['n8464276960','PL-00030'],array['n8464276960','PL-00031'],array['n8464276960','PL-00032'],array['n8464276960','PL-00033'],array['n8464276960','PL-00034'],array['n8464276960','PL-00035'],array['n8464276960','PL-00036'],array['n8464276960','PL-00037'],array['n8464276960','PL-00038'],array['n8464276960','PL-00039'],array['n8464276960','PL-00040'],array['n10996980642','PL-00041'],array['n10996980642','PL-00042'],array['n10996980642','PL-00043'],array['n10996980642','PL-00044'],array['n10996980642','PL-00045'],array['n10996980642','PL-00046'],array['n10996980642','PL-00047'],array['n10996980642','PL-00048'],array['n10996980642','PL-00049'],array['n10996980642','PL-00050'],array['n10996980642','PL-00051'],array['n10996980642','PL-00052'],array['n10996980642','PL-00053'],array['n10996980642','PL-00054'],array['n10996980642','PL-00055'],array['n10996980642','PL-00056'],array['n10996980642','PL-00057'],array['n10996980642','PL-00058'],array['n10996980642','PL-00059'],array['n10996980642','PL-00060'],array['n10996980642','PL-00061'],array['n10996980642','PL-00062'],array['n10996980642','PL-00063'],array['n10996980642','PL-00064'],array['n10996980642','PL-00065'],array['n10996980642','PL-00066'],array['n10996980642','PL-00067'],array['n10996980642','PL-00068'],array['n10996980642','PL-00069'],array['n10996980642','PL-00070'],array['n10996980642','PL-00071'],array['n10996980642','PL-00072'],array['n10996980642','PL-00073'],array['n10996980642','PL-00074'],array['n10996980642','PL-00075'],array['n10996980642','PL-00076'],array['n10996980642','PL-00077'],array['n10996980642','PL-00078'],array['n10996980642','PL-00079'],array['n10996980642','PL-00080'],array['n10996980642','PL-00081'],array['n10996980642','PL-00082'],array['n10996980642','PL-00083'],array['n10996980642','PL-00084'],array['n10996980642','PL-00085'],array['n10996980642','PL-00086'],array['n10996980642','PL-00087'],array['n10996980642','PL-00088'],array['n10996980642','PL-00089'],array['n10996980642','PL-00090'],array['n10996980642','PL-00091'],array['n6042843007','P-0003'],array['n8464276960','P-0005'],array['MEL-0012','P-0006'],array['n9080906036','P-0007'],array['n13395217689','P-0008'],array['n7444485005','P-0009'],array['n7448518931','P-0010'],array['n617639563','P-0011'],array['n4960540123','P-0012'],array['n4960540123','P-0013'],array['n4960540123','P-0014'],array['n2213793320','P-0015'],array['n2213793320','P-0016'],array['n2213793320','P-0017'],array['MEL-0987','P-0018'],array['MEL-1007','P-0019'],array['n7343399820','P-0020'],array['n7352816761','P-0021'],array['MEL-0004','P-0022'],array['n7448518934','P-0023'],array['MEL-0990','P-0024'],array['w40992551','P-0025'],array['n7467898593','P-0026'],array['MEL-0981','P-0027'],array['MEL-0975','P-0028'],array['n2952111187','P-0029'],array['n5158700364','P-0030'],array['n4846431902','P-0031'],array['w45899847','P-0032'],array['n5274974090','P-0033'],array['MEL-0989','P-0034'],array['w42533726','CH-0021.w42533726'],array['w42533726','CH-0010.w42533726'],array['w42533726','CH-0026.w42533726'],array['w42533726','CH-0004.w42533726'],array['w42533726','CH-0003.w42533726'],array['w42533726','CH-0027.w42533726'],array['w77380327','CH-0036.w77380327'],array['w77380327','CH-0007.w77380327'],array['w77380327','CH-0024.w77380327'],array['w77380327','CH-0004.w77380327'],array['w77380327','CH-0031.w77380327'],array['w77380327','CH-0017.w77380327'],array['w108107122','CH-0014.w108107122'],array['w108107122','CH-0003.w108107122'],array['w108107122','CH-0006.w108107122'],array['w108107122','CH-0028.w108107122'],array['w108107122','CH-0036.w108107122'],array['w108107122','CH-0035.w108107122'],array['n3319409334','CH-0046.n3319409334'],array['n3319409334','CH-0041.n3319409334'],array['n3319409334','CH-0056.n3319409334'],array['n3319409334','CH-0052.n3319409334'],array['n3319409334','CH-0040.n3319409334'],array['n3319409334','CH-0057.n3319409334'],array['n12435319826','CH-0042.n12435319826'],array['n12435319826','CH-0046.n12435319826'],array['n12435319826','CH-0059.n12435319826'],array['n12435319826','CH-0063.n12435319826'],array['n12435319826','CH-0057.n12435319826'],array['n12435319826','CH-0040.n12435319826'],array['n4248768550','CH-0079.n4248768550'],array['n4248768550','CH-0066.n4248768550'],array['n4248768550','CH-0069.n4248768550'],array['n4248768550','CH-0081.n4248768550'],array['n4248768550','CH-0075.n4248768550'],array['n4248768550','CH-0068.n4248768550'],array['n5274237680','CH-0076.n5274237680'],array['n5274237680','CH-0073.n5274237680'],array['n5274237680','CH-0068.n5274237680'],array['n5274237680','CH-0075.n5274237680'],array['n5274237680','CH-0067.n5274237680'],array['n5274237680','CH-0082.n5274237680'],array['n9332852616','CH-0076.n9332852616'],array['n9332852616','CH-0075.n9332852616'],array['n9332852616','CH-0080.n9332852616'],array['n9332852616','CH-0077.n9332852616'],array['n9332852616','CH-0068.n9332852616'],array['n9332852616','CH-0067.n9332852616']];
  c5 text[] := array['Les meilleurs tacos que j''ai goûtés, sérieux.','Incroyable, j''y retourne demain.','Le meilleur burger de Lille, je ne débats pas.','Fondant, généreux, parfait.','Allez-y les yeux fermés.','Coup de cœur total 😍','Rien à redire, 10/10.','Le Maroilles fait toute la différence.']; c4 text[] := array['Très bon, un peu d''attente mais ça vaut le coup.','Copieux et pas cher, validé.','Super bon, la sauce maison est top.','Bonne surprise, je recommande.','Frites croustillantes, burger juteux.','Un classique bien fait.']; c3 text[] := array['Correct sans plus.','Bon mais un peu trop salé.','Sympa pour dépanner.','Portion un peu juste pour le prix.']; c2 text[] := array['Déçu, c''était tiède.','Trop gras pour moi.','Pas fou cette fois.'];
  cl text[] := array['Faut que je teste !','Tu m''emmènes la prochaine fois ?','J''avoue il a l''air ouf','On y va samedi ?','Validé 🔥','Grave d''accord','Ça donne faim là','Le meilleur spot du quartier','Je préfère celui de Wazemmes perso','Trop bien vu !'];
  real_ids uuid[];
  demo_ids uuid[];
  friend_ids uuid[];
  r uuid; f uuid; m uuid; o int; rating numeric; txt text; i int; k int;
begin
  select coalesce(array_agg(id), '{}') into real_ids from public.profiles where not is_demo;

  -- 1. Comptes fictifs (le profil est créé tout seul par le déclencheur d'inscription)
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
         'demo' || g || '@demo.invalid', '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
         jsonb_build_object('pseudo', pseudos[g]), now() - random() * interval '90 days', now()
  from generate_series(1, array_length(pseudos, 1)) g;

  select array_agg(p.id order by u.email) into demo_ids
  from public.profiles p join auth.users u on u.id = p.id where u.email like '%@demo.invalid';
  update public.profiles p set is_demo = true, home_city = 'Lille',
    avatar = jsonb_build_object('bg', floor(random()*7)::int, 'skin', floor(random()*12)::int, 'face', floor(random()*5)::int,
      'hair', floor(random()*18)::int, 'hairColor', floor(random()*10)::int, 'eyes', floor(random()*7)::int, 'eyeColor', floor(random()*6)::int,
      'brows', floor(random()*6)::int, 'nose', floor(random()*5)::int, 'mouth', floor(random()*8)::int,
      'facialHair', case when random() < 0.3 then floor(random()*8)::int else 0 end,
      'glasses', case when random() < 0.25 then floor(random()*8)::int else 0 end,
      'outfit', floor(random()*8)::int, 'outfitColor', floor(random()*12)::int)
  where p.id = any(demo_ids);

  -- Les 40 premiers sont les « amis » : ils mangent, notent, commentent
  select array_agg(p.id) into friend_ids from public.profiles p where p.id = any(demo_ids) and p.pseudo = any(pseudos[1:40]);
  update public.profiles set bio = (array['Toujours partant pour un kebab 🌯','Étudiante à Lille, je note tout','Chasseur de frites croustillantes','Burger addict depuis 2009','Je teste, tu goûtes'])[1 + floor(random()*5)::int]
  where id = any(friend_ids);

  -- 2. Abonnements : tous les comptes fictifs te suivent, tu suis les 40 amis, les amis se suivent un peu entre eux
  foreach r in array real_ids loop
    insert into public.follows (follower_id, followee_id, created_at) select d, r, now() - power(random(), 2) * interval '120 days' from unnest(demo_ids) d on conflict do nothing;
    insert into public.follows (follower_id, followee_id) select r, f2 from unnest(friend_ids) f2 on conflict do nothing;
  end loop;
  insert into public.follows (follower_id, followee_id)
  select a, b from unnest(friend_ids) a cross join unnest(friend_ids) b where a <> b and random() < 0.25 on conflict do nothing;
  update public.follows set status = 'accepted' where follower_id = any(demo_ids) or followee_id = any(demo_ids);

  -- 3. Repas des amis (3 à 7 chacun) et 9 repas pour ton profil
  foreach f in array friend_ids || real_ids loop
    for k in 1 .. case when f = any(real_ids) then 9 else 3 + floor(random()*5)::int end loop
      o := 1 + floor(random() * array_length(opts, 1))::int;
      rating := least(5, greatest(1.5, round((3.2 + random()*2.2 - case when random() < 0.12 then 1.5 else 0 end) * 2) / 2));
      txt := case when rating >= 4.5 then c5[1 + floor(random()*array_length(c5,1))::int]
                  when rating >= 3.5 then c4[1 + floor(random()*array_length(c4,1))::int]
                  when rating >= 2.5 then c3[1 + floor(random()*array_length(c3,1))::int]
                  else c2[1 + floor(random()*array_length(c2,1))::int] end;
      insert into public.meals (user_id, place_id, ambiance, service, comment, verified, distance_m, eaten_at, created_at, is_demo)
      values (f, opts[o][1],
        case when random() < 0.6 then round((3 + random()*2) * 2) / 2 end,
        case when random() < 0.6 then round((2.5 + random()*2.5) * 2) / 2 end,
        case when random() < 0.85 then txt end, random() < 0.7, floor(random()*120)::int,
        now() - power(random(), 1.8) * interval '30 days', now(), true)
      returning id into m;
      insert into public.meal_items (meal_id, user_id, dish_id, rating) values (m, f, opts[o][2], rating);
    end loop;
  end loop;

  -- 4. Miams et commentaires
  insert into public.meal_likes (meal_id, user_id, created_at)
  select mm.id, d.id, mm.eaten_at + power(random(), 3) * least(interval '2 days', now() - mm.eaten_at) from public.meals mm
  cross join lateral (select x as id from unnest(demo_ids) x order by random()
    limit case when mm.user_id = any(real_ids) then 150 + floor(random()*350)::int else floor(random()*45)::int end) d
  where mm.is_demo and d.id <> mm.user_id on conflict do nothing;
  insert into public.meal_comments (meal_id, user_id, body, created_at)
  select mm.id, c.id, cl[1 + floor(random()*array_length(cl,1))::int], mm.eaten_at + random() * least(interval '1 day', now() - mm.eaten_at)
  from public.meals mm
  cross join lateral (select x as id from unnest(friend_ids) x order by random()
    limit case when mm.user_id = any(real_ids) then 4 + floor(random()*8)::int else floor(random()*4)::int end) c
  where mm.is_demo and c.id <> mm.user_id;

  -- 5. Messages privés : 15 conversations avec des amis, les plus récentes pas encore lues
  foreach r in array real_ids loop
    for i in 1 .. 15 loop
      insert into public.messages (sender_id, recipient_id, body, dish_id, created_at, read_at)
      select case when split_part(b, '|', 1) = 'B' then r else friend_ids[i] end,
             case when split_part(b, '|', 1) = 'B' then friend_ids[i] else r end,
             split_part(b, '|', 2), nullif(split_part(b, '|', 3), ''),
             now() - (16 - i) * interval '6 hours' + n * interval '4 minutes',
             case when i <= 10 or split_part(b, '|', 1) = 'B' then now() end
      from unnest(case i when 1 then array['A|Yo t''as testé le nouveau tacos à Wazemmes ?','B|Pas encore, il est bien ?','A|Une dinguerie, sauce fromagère maison','A|Viens on y va samedi'] when 2 then array['A|Ton dernier post m''a donné faim 😂','B|Haha il était trop bon','A|C''était où exactement ?','B|Big Fernand, le Brigitte|PL-00001','A|Noté 🔥'] when 3 then array['A|Tu me conseilles quoi au Pacha ?','B|Le Maxi Kebab boeuf, sans hésiter|PL-00045','A|Avec frites ?','B|Évidemment','A|Je veux pas me louper ce soir'] when 4 then array['A|Go burger ce soir ?','B|Grave, 20h ?','A|Parfait, je réserve'] when 5 then array['A|J''ai suivi ton conseil pour Big Fernand, incroyable','A|Le Brigitte 🔥|PL-00001','B|Je t''avais dit 😎'] when 6 then array['A|T''as vu le classement de la semaine ?','B|Je suis 3e 😤','A|Je vais te doubler ce week-end'] when 7 then array['A|Tu peux me faire découvrir un spot dans le Vieux-Lille ?','B|Junk, et prends le cookie mi-cuit|P-0005','A|Ça marche, merci !'] when 8 then array['A|Merci pour la reco, c''était top !'] when 9 then array['A|On fait un défi kebab ce week-end ?','A|Le perdant paie'] when 10 then array['A|Ton profil est trop stylé','A|Tu fais comment pour avoir autant de légendaires ?'] when 11 then array['A|Tu manges où demain midi ?'] when 12 then array['A|J''ai ajouté une carte légendaire 😎','A|Viens voir mon album'] when 13 then array['A|Grosse dinguerie la friterie que t''as postée','A|C''est laquelle ?'] when 14 then array['A|Tu connais un bon resto pas cher vers Fives ?'] when 15 then array['A|Hâte de voir ton prochain repas','A|Poste vite 📸'] end) with ordinality as t(b, n);
    end loop;
  end loop;
end $$;

-- Photos de démo : vraies photos de plats (Unsplash, licence libre : https://unsplash.com/license).
-- Chaque repas de démo reçoit une photo du même type que son plat. Les vraies photos des membres ne sont pas touchées.
with kinds(dish_id, kind) as (values
  ('CH-0003.w108107122','burger'),
  ('CH-0003.w42533726','burger'),
  ('CH-0004.w42533726','burger'),
  ('CH-0004.w77380327','burger'),
  ('CH-0006.w108107122','burger'),
  ('CH-0007.w77380327','burger'),
  ('CH-0010.w42533726','burger'),
  ('CH-0014.w108107122','burger'),
  ('CH-0017.w77380327','burger'),
  ('CH-0021.w42533726','sandwich'),
  ('CH-0024.w77380327','burger'),
  ('CH-0026.w42533726','fries'),
  ('CH-0027.w42533726','fries'),
  ('CH-0028.w108107122','fries'),
  ('CH-0031.w77380327','dessert'),
  ('CH-0035.w108107122','dessert'),
  ('CH-0036.w108107122','dessert'),
  ('CH-0036.w77380327','dessert'),
  ('CH-0040.n12435319826','burger'),
  ('CH-0040.n3319409334','burger'),
  ('CH-0041.n3319409334','burger'),
  ('CH-0042.n12435319826','burger'),
  ('CH-0046.n12435319826','burger'),
  ('CH-0046.n3319409334','burger'),
  ('CH-0052.n3319409334','burger'),
  ('CH-0056.n3319409334','burger'),
  ('CH-0057.n12435319826','burger'),
  ('CH-0057.n3319409334','burger'),
  ('CH-0059.n12435319826','burger'),
  ('CH-0063.n12435319826','chicken'),
  ('CH-0066.n4248768550','taco'),
  ('CH-0067.n5274237680','taco'),
  ('CH-0067.n9332852616','taco'),
  ('CH-0068.n4248768550','taco'),
  ('CH-0068.n5274237680','taco'),
  ('CH-0068.n9332852616','taco'),
  ('CH-0069.n4248768550','taco'),
  ('CH-0073.n5274237680','taco'),
  ('CH-0075.n4248768550','taco'),
  ('CH-0075.n5274237680','taco'),
  ('CH-0075.n9332852616','taco'),
  ('CH-0076.n5274237680','taco'),
  ('CH-0076.n9332852616','taco'),
  ('CH-0077.n9332852616','taco'),
  ('CH-0079.n4248768550','taco'),
  ('CH-0080.n9332852616','chicken'),
  ('CH-0081.n4248768550','chicken'),
  ('CH-0082.n5274237680','chicken'),
  ('Je veux pas me louper','plate'),
  ('Le perdant paie','plate'),
  ('P-0003','plate'),
  ('P-0005','dessert'),
  ('P-0006','burger'),
  ('P-0007','plate'),
  ('P-0008','plate'),
  ('P-0009','kebab'),
  ('P-0010','fries'),
  ('P-0011','plate'),
  ('P-0012','plate'),
  ('P-0013','plate'),
  ('P-0014','dessert'),
  ('P-0015','plate'),
  ('P-0016','plate'),
  ('P-0017','plate'),
  ('P-0018','plate'),
  ('P-0019','plate'),
  ('P-0020','pizza'),
  ('P-0021','pizza'),
  ('P-0022','pizza'),
  ('P-0023','bowl'),
  ('P-0024','bowl'),
  ('P-0025','plate'),
  ('P-0026','bowl'),
  ('P-0027','bowl'),
  ('P-0028','bowl'),
  ('P-0029','bowl'),
  ('P-0030','bowl'),
  ('P-0031','dessert'),
  ('P-0032','dessert'),
  ('P-0033','dessert'),
  ('P-0034','dessert'),
  ('PL-00001','burger'),
  ('PL-00002','burger'),
  ('PL-00003','burger'),
  ('PL-00004','burger'),
  ('PL-00005','burger'),
  ('PL-00006','burger'),
  ('PL-00007','burger'),
  ('PL-00008','burger'),
  ('PL-00009','burger'),
  ('PL-00010','burger'),
  ('PL-00011','burger'),
  ('PL-00012','burger'),
  ('PL-00013','burger'),
  ('PL-00018','kebab'),
  ('PL-00019','kebab'),
  ('PL-00020','kebab'),
  ('PL-00021','fries'),
  ('PL-00022','kebab'),
  ('PL-00027','dessert'),
  ('PL-00028','dessert'),
  ('PL-00029','burger'),
  ('PL-00030','burger'),
  ('PL-00031','burger'),
  ('PL-00032','burger'),
  ('PL-00033','burger'),
  ('PL-00034','burger'),
  ('PL-00035','burger'),
  ('PL-00036','burger'),
  ('PL-00037','fries'),
  ('PL-00038','fries'),
  ('PL-00039','dessert'),
  ('PL-00040','dessert'),
  ('PL-00041','kebab'),
  ('PL-00042','kebab'),
  ('PL-00043','kebab'),
  ('PL-00044','kebab'),
  ('PL-00045','kebab'),
  ('PL-00046','kebab'),
  ('PL-00047','kebab'),
  ('PL-00048','kebab'),
  ('PL-00049','kebab'),
  ('PL-00050','kebab'),
  ('PL-00051','kebab'),
  ('PL-00052','kebab'),
  ('PL-00053','kebab'),
  ('PL-00054','kebab'),
  ('PL-00055','sandwich'),
  ('PL-00056','sandwich'),
  ('PL-00057','sandwich'),
  ('PL-00058','sandwich'),
  ('PL-00059','sandwich'),
  ('PL-00060','sandwich'),
  ('PL-00061','sandwich'),
  ('PL-00062','sandwich'),
  ('PL-00063','sandwich'),
  ('PL-00064','chicken'),
  ('PL-00065','chicken'),
  ('PL-00066','burger'),
  ('PL-00067','burger'),
  ('PL-00068','burger'),
  ('PL-00069','burger'),
  ('PL-00070','sandwich'),
  ('PL-00071','sandwich'),
  ('PL-00072','sandwich'),
  ('PL-00073','sandwich'),
  ('PL-00074','sandwich'),
  ('PL-00075','bowl'),
  ('PL-00076','bowl'),
  ('PL-00077','bowl'),
  ('PL-00078','bowl'),
  ('PL-00079','bowl'),
  ('PL-00080','bowl'),
  ('PL-00081','bowl'),
  ('PL-00082','bowl'),
  ('PL-00083','chicken'),
  ('PL-00084','chicken'),
  ('PL-00085','chicken'),
  ('PL-00086','chicken'),
  ('PL-00087','fries'),
  ('PL-00088','fries'),
  ('PL-00089','fries'),
  ('PL-00090','dessert'),
  ('PL-00091','dessert')
), pics(kind, urls) as (values
  ('burger', array['https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1610440042657-612c34d95e9f?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1607013251379-e6eecfffe234?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1757834787931-ddd70f3379a5?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1767065703793-7012f5fced19?auto=format&fit=crop&w=900&h=900&q=75']),
  ('pizza', array['https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1593504049359-74330189a345?auto=format&fit=crop&w=900&h=900&q=75']),
  ('kebab', array['https://images.unsplash.com/photo-1699728088614-7d1d4277414b?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1778168199427-4e839943d20f?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1633321702518-7feccafb94d5?auto=format&fit=crop&w=900&h=900&q=75']),
  ('taco', array['https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1768716575089-7ba787da9afb?auto=format&fit=crop&w=900&h=900&q=75']),
  ('fries', array['https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1518013431117-eb1465fa5752?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1598679253544-2c97992403ea?auto=format&fit=crop&w=900&h=900&q=75']),
  ('chicken', array['https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1764018292116-003fd7d1a0ba?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1766589221606-08bc21fa1acd?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1562967916-eb82221dfb92?auto=format&fit=crop&w=900&h=900&q=75']),
  ('sandwich', array['https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1539252554453-80ab65ce3586?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1655279562015-047c3da9a271?auto=format&fit=crop&w=900&h=900&q=75']),
  ('bowl', array['https://images.unsplash.com/photo-1768326119231-bf064c1b8fdf?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1597958792579-bd3517df6399?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1759922222212-3657d43bd5b5?auto=format&fit=crop&w=900&h=900&q=75']),
  ('dessert', array['https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=900&h=900&q=75']),
  ('bread', array['https://images.unsplash.com/photo-1623334044303-241021148842?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1691480162735-9b91238080f6?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1599940778173-e276d4acb2bb?auto=format&fit=crop&w=900&h=900&q=75']),
  ('drink', array['https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1553787499-6f9133860278?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=900&h=900&q=75']),
  ('plate', array['https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1657053460900-3a12f32b592f?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1568376794508-ae52c6ab3929?auto=format&fit=crop&w=900&h=900&q=75','https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&h=900&q=75'])
), pick as (
  select distinct on (m.id) m.id, p.urls[1 + floor(random() * array_length(p.urls, 1))::int] as url
  from public.meals m
  join public.meal_items i on i.meal_id = m.id
  join kinds k on k.dish_id = i.dish_id
  join pics p on p.kind = k.kind
  where m.is_demo and (m.photo_path is null or m.photo_path like 'https://images.unsplash.com/%')
  order by m.id
)
update public.meals m set photo_path = pick.url from pick where pick.id = m.id;

-- Vérification
select (select count(*) from public.profiles where is_demo) as comptes_demo,
       (select count(*) from public.meals where is_demo) as repas_demo,
       (select count(*) from public.meal_likes l join public.meals m on m.id = l.meal_id where m.is_demo) as miams,
       (select count(*) from public.messages m join public.profiles p on p.id = m.sender_id where p.is_demo) as messages_recus,
       (select count(*) from public.meals where is_demo and photo_path is not null) as repas_avec_photo;

-- >>>>> demo_favoris.sql
-- ============================================================
-- Démo : les amis de démo mettent 3 à 6 restos en favoris, pour remplir « Recommandations d'amis ».
-- À lancer seul, après etape5_favoris.sql et demo_influenceur.sql. Relançable.
-- Effacé par demo_suppression.sql (les favoris partent avec les comptes de démo).
-- ============================================================

with places as (
  select distinct place_id from public.meals where is_demo
), friends as (
  select p.id from public.profiles p
  where p.is_demo and exists (
    select 1 from public.follows fo join public.profiles r on r.id = fo.follower_id
    where fo.followee_id = p.id and fo.status = 'accepted' and not r.is_demo)
)
insert into public.place_favorites (user_id, place_id, created_at)
select f.id, x.place_id, now() - random() * interval '30 days'
from friends f
cross join lateral (
  select pl.place_id from places pl
  order by md5(pl.place_id || f.id::text)
  limit 3 + abs(hashtext(f.id::text)) % 4
) x
on conflict do nothing;

select count(*) as favoris_demo, count(distinct place_id) as restos
from public.place_favorites f join public.profiles p on p.id = f.user_id where p.is_demo;
