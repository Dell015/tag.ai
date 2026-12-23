-- 048: block a player (Admin, Players). Run after 047. Safe to run twice.
--   A blocked player is signed out, cannot sign in again and cannot add anything. Their posts are hidden while they are
--   blocked and come back if they are unblocked. Coins, decks and payments stay as they are. Admins cannot be blocked.

create table if not exists private.blocked (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason  text not null check (char_length(reason) between 1 and 200),
  at      timestamptz not null default now(),
  by      uuid references auth.users(id) on delete set null
);
alter table private.blocked enable row level security;

create or replace function private.is_blocked(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.blocked b where b.user_id = uid);
$$;

/** Why the signed in player is blocked, or nothing. The app asks this when it loads the account. */
create or replace function public.my_block() returns text
language sql stable security definer set search_path = '' as $$
  select b.reason from private.blocked b where b.user_id = auth.uid();
$$;

-- ─── What a blocked player can no longer do ──────────────────────────────────
-- Blocking removes the session, but a phone that is already signed in holds a pass that works for up to an hour.
-- These stop that hour.
create or replace function private.stop_blocked() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and private.is_blocked(auth.uid()) then
    raise exception 'This account is blocked.' using errcode = '42501';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['posts', 'post_cheers', 'post_reports', 'card_reports', 'player_reports', 'suggestions', 'payment_requests', 'redemptions', 'redeem_attempts', 'owned_items', 'referrals', 'stacks'] loop
    execute format('drop trigger if exists stop_blocked on public.%I', t);
    execute format('create trigger stop_blocked before insert on public.%I for each row execute function private.stop_blocked()', t);
  end loop;
  drop trigger if exists stop_blocked on public.profiles;
  create trigger stop_blocked before update of username, avatar on public.profiles for each row execute function private.stop_blocked();
end $$;

-- Photos and payment screenshots use the same rule as before (047), plus the block.
create or replace function private.file_room(p_bucket text, p_max int) returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.is_blocked(auth.uid())
     and count(*) < p_max from storage.objects o where o.bucket_id = p_bucket and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;

-- Deleting the account would undo the block, so a blocked player asks by email.
create or replace function private.may_leave(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if private.is_blocked(uid) then raise exception 'This account is blocked. Email us to delete it.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.admins a where a.user_id = uid) then
    raise exception 'Admin accounts cannot be deleted here.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.payment_requests r where r.user_id = uid and r.status = 'pending' and r.claimed_at is not null) then
    raise exception 'A payment is still being checked. Wait for it, or cancel it in the Shop first.' using errcode = 'P0001';
  end if;
end $$;

-- The Cards feed, the same as before without posts from blocked players. (The first line only matters on a fresh copy.)
drop function if exists public.list_posts(text, boolean, integer);
create or replace function public.list_posts(p_sort text default 'new', p_dir text default 'desc', p_period text default 'all', p_kind text default null, p_deck text default null, p_adult boolean default false, p_limit integer default 40)
returns table (id uuid, author_id uuid, author_name text, author_avatar text, kind text, deck_id text, body text, created_at timestamptz, cheers integer, mine boolean, cheered boolean)
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as uid, coalesce((select p.is_adult_confirmed from public.profiles p where p.id = (select auth.uid())), false) as adult),
  base as (
    select po.*, pr.username, pr.avatar,
      (select count(*) from public.post_cheers c where c.post_id = po.id)::int as total,
      (select count(*) from public.post_cheers c join public.profiles cp on cp.id = c.user_id
         where c.post_id = po.id and c.user_id <> po.author_id and cp.created_at <= now() - interval '7 days')::int as weight
    from public.posts po join public.profiles pr on pr.id = po.author_id, me
    where not po.hidden
      and not exists (select 1 from private.blocked b where b.user_id = po.author_id)
      and (po.deck_id <> 'adult' or (p_adult and me.adult))
      and not exists (select 1 from public.post_reports r where r.post_id = po.id and r.reporter_id = me.uid)
      and (p_kind is null or po.kind = p_kind)
      and (p_deck is null or po.deck_id = p_deck)
      and case p_period
            when 'day' then po.created_at >= now() - interval '1 day'
            when 'week' then po.created_at >= now() - interval '7 days'
            when 'month' then po.created_at >= date_trunc('month', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila'
            else true end
  )
  select b.id, b.author_id, coalesce(b.username, 'Player'), b.avatar, b.kind, b.deck_id, b.body, b.created_at, b.total,
         b.author_id = me.uid, exists (select 1 from public.post_cheers c where c.post_id = b.id and c.user_id = me.uid)
  from base b, me
  order by
    case when p_sort = 'top' and p_dir = 'asc' then b.weight end asc,
    case when p_sort = 'top' and p_dir <> 'asc' then b.weight end desc,
    case when p_sort = 'top' and p_dir = 'asc' then b.total end asc,
    case when p_sort = 'top' and p_dir <> 'asc' then b.total end desc,
    case when p_sort <> 'top' and p_dir = 'asc' then b.created_at end asc,
    b.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

-- ─── Admin ───────────────────────────────────────────────────────────────────
/** Players by nickname, email or code. With nothing typed: blocked players first, then the newest accounts. */
create or replace function public.admin_find_players(p_q text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := lower(btrim(coalesce(p_q, ''))); pat text;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  pat := '%' || replace(replace(replace(s, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return coalesce((select jsonb_agg(to_jsonb(q) order by (q."blockedAt" is null), coalesce(q."blockedAt", q."createdAt") desc) from (
    select p.id as "userId", p.username as name, p.avatar, p.code, u.email::text as email, u.created_at as "createdAt", floor(p.coins)::int as coins,
      exists (select 1 from public.admins a where a.user_id = p.id) as admin,
      (select count(*)::int from public.player_reports r where r.reported_id = p.id and r.status = 'open') as reports,
      (select count(*)::int from public.posts po where po.author_id = p.id) as posts,
      b.at as "blockedAt", b.reason
    from public.profiles p join auth.users u on u.id = p.id left join private.blocked b on b.user_id = p.id
    where s = '' or lower(p.username) like pat or lower(u.email::text) like pat or lower(p.code) = s
    order by (b.at is null), coalesce(b.at, u.created_at) desc limit 30) q), '[]'::jsonb);
end $$;

create or replace function public.admin_block_player(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare why text := left(btrim(regexp_replace(coalesce(p_reason, ''), '\s+', ' ', 'g')), 200);
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if why = '' then raise exception 'Say why, the player sees it.' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then raise exception 'Player not found' using errcode = 'P0002'; end if;
  if exists (select 1 from public.admins a where a.user_id = p_user) then raise exception 'Admins cannot be blocked.' using errcode = 'P0001'; end if;
  if private.is_blocked(p_user) then raise exception 'Already blocked.' using errcode = 'P0001'; end if;
  insert into private.blocked (user_id, reason, by) values (p_user, why, auth.uid());
  -- Sign in checks this date. Removing the sessions signs every phone out.
  update auth.users u set banned_until = now() + interval '100 years' where u.id = p_user;
  delete from auth.sessions s where s.user_id = p_user;
  update public.player_reports r set status = 'actioned' where r.reported_id = p_user and r.status = 'open';
  perform private.audit('player.blocked', p_user, why);
end $$;

create or replace function public.admin_unblock_player(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  delete from private.blocked b where b.user_id = p_user;
  if not found then raise exception 'This player is not blocked.' using errcode = 'P0002'; end if;
  update auth.users u set banned_until = null where u.id = p_user;
  perform private.audit('player.unblocked', p_user, 'Unblocked');
end $$;

-- The admin list of reported posts now says who wrote them, so they can be blocked from there.
drop function if exists public.admin_reported_posts();
create function public.admin_reported_posts()
returns table (id uuid, author_name text, kind text, deck_id text, body text, hidden boolean, reports integer, created_at timestamptz, author_id uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select po.id, coalesce(pr.username, 'Player'), po.kind, po.deck_id, po.body, po.hidden, (select count(*) from public.post_reports r where r.post_id = po.id)::int, po.created_at, po.author_id
    from public.posts po join public.profiles pr on pr.id = po.author_id
    where exists (select 1 from public.post_reports r where r.post_id = po.id) and not private.is_blocked(po.author_id)
    order by po.hidden desc, po.created_at desc limit 50;
end $$;

-- ─── Who may call what ───────────────────────────────────────────────────────
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.pronamespace::regnamespace::text as ns, p.proname from pg_proc p where
      (p.pronamespace = 'public'::regnamespace and p.proname in ('my_block', 'list_posts', 'admin_find_players', 'admin_block_player', 'admin_unblock_player', 'admin_reported_posts'))
   or (p.pronamespace = 'private'::regnamespace and p.proname in ('is_blocked', 'stop_blocked', 'file_room', 'may_leave'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.ns = 'public' or f.proname = 'file_room' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
revoke all on private.blocked from public, anon, authenticated;
