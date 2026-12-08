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
