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
