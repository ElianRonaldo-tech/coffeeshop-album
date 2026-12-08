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
