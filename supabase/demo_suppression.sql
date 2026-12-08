-- ============================================================
-- Supprime TOUTE la démo (comptes fictifs, leurs repas, miams, commentaires, messages, abonnements).
-- Tes vrais comptes et tes vrais repas ne sont pas touchés. À lancer avant le lancement public.
-- ============================================================
delete from public.meals where is_demo;
delete from auth.users where email like '%@demo.invalid';
select (select count(*) from public.profiles where is_demo) as comptes_demo_restants;
