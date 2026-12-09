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
