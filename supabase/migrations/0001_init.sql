-- Prototype : profils (pseudo), carnet de dégustation et avis.
-- Les shops et les cartes sont dans le code (src/data/*.json) pour l'instant.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 3 and 24 and pseudo ~ '^[A-Za-z0-9_.-]+$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Crée le profil automatiquement à l'inscription, avec le pseudo choisi.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data ->> 'pseudo');
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Vérifie qu'un pseudo est libre avant l'inscription (sans exposer la table).
create function public.pseudo_available(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where lower(pseudo) = lower(p));
$$;
grant execute on function public.pseudo_available(text) to anon, authenticated;

-- Le carnet : une ligne = une carte dans l'album d'un utilisateur.
create table public.tastings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  product_id text not null,               -- ex. "F-0134" (fiche variété @ shop)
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
create index tastings_product_idx on public.tastings (product_id) where review_public;
alter table public.tastings enable row level security;
create policy "tastings: read own" on public.tastings for select to authenticated using ((select auth.uid()) = user_id);
create policy "tastings: insert own" on public.tastings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tastings: update own" on public.tastings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tastings: delete own" on public.tastings for delete to authenticated using ((select auth.uid()) = user_id);

-- Avis publics d'une carte : jamais la note perso, et pas de pseudo si l'avis est anonyme.
create function public.get_reviews(p_product_id text)
returns table (id uuid, product_id text, taste smallint, effect smallint, review text, pseudo text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.id, t.product_id, t.taste, t.effect, t.review,
         case when t.anonymous then null else p.pseudo end,
         t.created_at
  from public.tastings t join public.profiles p on p.id = t.user_id
  where t.product_id = p_product_id and t.review_public and t.review is not null
  order by t.created_at desc
  limit 100;
$$;
grant execute on function public.get_reviews(text) to anon, authenticated;
