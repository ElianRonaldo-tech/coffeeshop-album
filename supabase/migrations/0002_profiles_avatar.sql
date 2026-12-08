-- Profil complet + avatar. À lancer une fois dans Supabase > SQL Editor (après 0001).

alter table public.profiles
  add column if not exists avatar jsonb,
  add column if not exists bio text check (char_length(bio) <= 280),
  add column if not exists home_city text check (char_length(home_city) <= 60),
  add column if not exists country text check (char_length(country) <= 60),
  add column if not exists favorite_type text check (favorite_type in ('indica', 'sativa', 'hybrid', 'all')),
  add column if not exists favorite_form text check (favorite_form in ('weed', 'hash', 'preroll', 'edible', 'extract')),
  add column if not exists experience text check (experience in ('curious', 'regular', 'connoisseur')),
  add column if not exists album_public boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- Un profil (pseudo, avatar, bio…) est public : c'est ce que les autres voient à côté des avis.
-- Rien de privé dans cette table (l'e-mail reste dans auth.users).
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: public read" on public.profiles for select to anon, authenticated using (true);

-- Si l'utilisateur a laissé son album public, les autres voient quelles cartes il a (jamais ses notes perso).
create or replace function public.get_public_album(p_pseudo text)
returns table (product_id text, taste smallint, effect smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.product_id, t.taste, t.effect, t.created_at
  from public.tastings t join public.profiles p on p.id = t.user_id
  where lower(p.pseudo) = lower(p_pseudo) and p.album_public
  order by t.created_at desc;
$$;
grant execute on function public.get_public_album(text) to anon, authenticated;

-- Les avis renvoient maintenant aussi l'avatar de l'auteur (sauf avis anonyme).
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
  order by t.created_at desc
  limit 100;
$$;
grant execute on function public.get_reviews(text) to anon, authenticated;
