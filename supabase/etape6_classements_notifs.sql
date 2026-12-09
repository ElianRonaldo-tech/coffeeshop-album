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
