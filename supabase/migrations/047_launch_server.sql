-- 047: the server side of the launch list. Safe to run twice.
--   1. Pot, coin and room functions closed. Online rooms and friends are off here too, not only hidden in the app.
--   2. Limits where they were missing, and the code limit that did not count.
--   3. Welcome coins come after the first finished game instead of at sign up.
--   4. Players can delete their own account.
--   5. Crash log for Admin.
--   6. Simple counts for Admin.
-- Turning rooms back on later: grant execute on the functions in part 1 to authenticated, schedule
-- private.close_idle_rooms() again, and set ROOMS_ON in src/lib/features.ts.

-- ─── 1. Closed functions ─────────────────────────────────────────────────────
do $$
declare f record; r record;
begin
  -- Coins still sitting in a room that never started go back first.
  for r in select code from public.rooms where data ->> 'status' = 'lobby' loop perform private.refund_room_all(r.code); end loop;
  delete from public.rooms;
  delete from public.presence;

  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'spend_coins', 'refund_coins', 'add_to_pot', 'contribute_room', 'withdraw_from_pot',
    'publish_room', 'join_room', 'agree_room', 'leave_room', 'get_room', 'set_skips', 'start_game', 'push_game', 'claim_game',
    'get_game_state', 'transfer_game', 'finish_game',
    'invite_friend', 'friend_request', 'respond_friend', 'remove_friend', 'list_friends', 'touch_presence')
  loop execute format('revoke execute on function %s from public, anon, authenticated', f.sig); end loop;

  -- Helpers in the private schema are called by other functions and triggers, never by a player.
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname not in ('list_public_profiles', 'norm_text')
  loop execute format('revoke execute on function %s from public, anon, authenticated', f.sig); end loop;

  if exists (select 1 from pg_namespace where nspname = 'cron') then
    execute $c$ select cron.unschedule(jobid) from cron.job where jobname = 'close-idle-rooms' $c$;
  end if;
end $$;

-- ─── 2. Limits ───────────────────────────────────────────────────────────────
create table if not exists private.hits (
  user_id uuid not null references auth.users(id) on delete cascade,
  what    text not null,
  at      timestamptz not null default now()
);
create index if not exists hits_user_what_at on private.hits (user_id, what, at);
alter table private.hits enable row level security;

/** Counts one try. False when there were already `p_max` in the window. Rows older than 2 days are cleared on the way. */
create or replace function private.allow(p_what text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text || p_what, 0));
  delete from private.hits h where h.user_id = uid and h.at < now() - interval '2 days';
  if (select count(*) from private.hits h where h.user_id = uid and h.what = p_what and h.at > now() - p_window) >= p_max then return false; end if;
  insert into private.hits (user_id, what) values (uid, p_what);
  return true;
end $$;

-- A wrong code used to raise an error, and an error undoes everything before it, the counted try included.
-- So the limit of 8 never filled up. Refusals are now an answer ({"type":"error"}) and the try stays counted.
create or replace function public.redeem_code(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c text; v public.redeem_codes%rowtype; res text; inviter_name text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  c := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  if c = '' then return jsonb_build_object('type', 'error', 'message', 'Type a code.'); end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text || 'redeem', 0));
  if (select count(*) from public.redeem_attempts a where a.user_id = uid and a.at > now() - interval '10 minutes') >= 8 then
    return jsonb_build_object('type', 'error', 'message', 'Too many tries. Wait a few minutes.');
  end if;

  select * into v from public.redeem_codes r where r.code = c for update;
  if found then
    if not v.active or (v.expires_at is not null and v.expires_at < now()) or (v.max_uses is not null and v.used >= v.max_uses) then
      insert into public.redeem_attempts (user_id) values (uid);
      return jsonb_build_object('type', 'error', 'message', 'This code is no longer valid.');
    end if;
    if exists (select 1 from public.redemptions d where d.code = c and d.user_id = uid) then
      return jsonb_build_object('type', 'error', 'message', 'You already used this code.');
    end if;
    insert into public.redemptions (code, user_id) values (c, uid);
    update public.redeem_codes r set used = r.used + 1 where r.code = c;
    insert into public.transactions (user_id, kind, amount, note) values (uid, 'voucher', v.value, 'Code ' || c);
    insert into public.messages (user_id, title, body) values (uid, 'You got ' || v.value || ' coins', 'The code ' || c || ' was redeemed.');
    return jsonb_build_object('type', 'voucher', 'coins', v.value);
  end if;

  insert into public.redeem_attempts (user_id) values (uid);
  if c ~ '^[A-Z0-9]{6}$' then
    res := private.link_inviter(uid, c);
    if res = 'ok' then
      select p.username into inviter_name from public.profiles p where p.code = c or private.old_ref_code(p.id) = c limit 1;
      return jsonb_build_object('type', 'friend', 'name', inviter_name);
    elsif res <> 'not found' then
      return jsonb_build_object('type', 'error', 'message', res);
    end if;
  end if;
  return jsonb_build_object('type', 'error', 'message', 'That code does not exist.');
end $$;

create or replace function public.claim_referral(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_code is null or p_code !~ '^[A-Za-z0-9]{6}$' then return false; end if;
  if not private.allow('invite_link', 10, interval '1 day') then return false; end if;
  return private.link_inviter(uid, p_code) = 'ok';
end $$;

create or replace function public.report_post(p_post uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if (select count(*) from public.post_reports r where r.reporter_id = uid and r.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many reports today. Try again tomorrow.' using errcode = '54000';
  end if;
  -- A brand new account can report, but its report does not count towards hiding the card.
  insert into public.post_reports (post_id, reporter_id, reason) values (p_post, uid, left(nullif(btrim(p_reason), ''), 200)) on conflict do nothing;
  if (select count(*) from public.post_reports r join auth.users u on u.id = r.reporter_id where r.post_id = p_post and u.created_at < now() - interval '1 day') >= 2 then
    update public.posts set hidden = true where id = p_post;
  end if;
end $$;

-- Names: 10 changes a day. Liked and trashed cards: 2,000 each, more than twice every card in the game.
create or replace function private.profile_rename_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() = new.id and old.username is not null and new.username is distinct from old.username
     and not private.allow('rename', 10, interval '1 day') then
    raise exception 'Too many name changes today. Try again tomorrow.' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists profiles_rename_limit on public.profiles;
create trigger profiles_rename_limit before update of username on public.profiles for each row execute function private.profile_rename_limit();

create or replace function private.marks_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n >= 2000 then raise exception 'This list is full. Remove some cards first.' using errcode = '54000'; end if;
  return new;
end $$;
drop trigger if exists saved_cards_limit on public.saved_cards;
create trigger saved_cards_limit before insert on public.saved_cards for each row execute function private.marks_limit();
drop trigger if exists trashed_cards_limit on public.trashed_cards;
create trigger trashed_cards_limit before insert on public.trashed_cards for each row execute function private.marks_limit();

-- Posting is 5 cards a day, counted from the cards that still exist. Deleting one no longer frees a place for ever.
create or replace function private.posts_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not private.allow('post', 10, interval '1 day') then
    raise exception 'You have posted a lot today. Come back tomorrow' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists posts_limit on public.posts;
create trigger posts_limit before insert on public.posts for each row execute function private.posts_limit();

-- Nothing in the app uses these two any more.
revoke all on public.custom_cards from authenticated;
revoke insert, delete on public.suggestion_likes from authenticated;

-- Any signed in player could list every nickname and photo in one call. Rooms and friends needed that; now only admins do.
create or replace function private.list_public_profiles() returns table (id uuid, username text, avatar text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.avatar from public.profiles p where p.id = auth.uid() or public.is_admin();
$$;

-- Photos and payment screenshots: a few files for each player, and players can see and remove their own photos.
create or replace function private.file_room(p_bucket text, p_max int) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < p_max from storage.objects o where o.bucket_id = p_bucket and (storage.foldername(o.name))[1] = auth.uid()::text;
$$;
drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text and private.file_room('avatars', 20));
drop policy if exists receipts_insert_own on storage.objects;
create policy receipts_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text and private.file_room('receipts', 60));
drop policy if exists avatars_select_own on storage.objects;
create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

-- ─── 3 and 6. Game counts and the welcome coins ──────────────────────────────
/** One number for each day and thing counted. No player is named here. */
create table if not exists private.counts (
  day date not null default (now() at time zone 'Asia/Manila')::date,
  what text not null,
  n int not null default 0,
  primary key (day, what)
);
alter table private.counts enable row level security;

/** When an account started and finished its first game. Needed once, for the welcome coins and the sign up steps in Admin. */
create table if not exists private.first_game (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz,
  finished_at timestamptz
);
alter table private.first_game enable row level security;

create or replace function private.count_one(p_what text) returns void
language sql security definer set search_path = '' as $$
  insert into private.counts (what, n) values (p_what, 1) on conflict (day, what) do update set n = private.counts.n + 1;
$$;

create or replace function public.count_game(p_what text, p_cards int) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); c int := greatest(0, least(coalesce(p_cards, 0), 1000)); size text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_what is null or p_what not in ('start', 'finish', 'quit') then raise exception 'Unknown count' using errcode = '22023'; end if;
  if not private.allow('game', 60, interval '1 day') then return; end if;
  size := case when c < 5 then '0-4' when c < 10 then '5-9' when c < 20 then '10-19' when c < 40 then '20-39' when c < 80 then '40-79' else '80+' end;
  perform private.count_one(p_what);
  if p_what <> 'start' then perform private.count_one(p_what || ':' || size); end if;
  insert into private.first_game (user_id, started_at) values (uid, now()) on conflict (user_id) do nothing;
  -- A real first game: at least 5 cards.
  if p_what = 'finish' and c >= 5 then
    update private.first_game g set finished_at = now() where g.user_id = uid and g.finished_at is null;
    update public.referrals r set played_at = now() where r.invitee = uid and r.paid_at is null and r.played_at is null;
  end if;
end $$;

-- Sign up no longer gives coins. Everything else about a new account stays the same.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uname text := nullif(btrim(new.raw_user_meta_data ->> 'username'), '');
  av    text := new.raw_user_meta_data ->> 'avatar';
begin
  if uname is not null and (
       uname !~ '^[A-Za-z0-9_]{2,16}$'
       or exists (select 1 from public.profiles p where lower(p.username) = lower(uname))
     ) then
    uname := null;
  end if;
  if av is null or av !~ '^c[0-9]$' then
    av := 'c0';
  end if;
  insert into public.profiles (id, username, avatar) values (new.id, uname, av);
  return new;
end $$;

/**
 * Pays what a first finished game earns: 30 welcome coins, and the invite reward when the player was invited.
 * Each is one of: paid (just now), wait (played, but the account is too new), play (no finished game yet), done.
 */
create or replace function public.claim_rewards() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); welcome text; invite text := 'done'; made timestamptz; ok boolean; played timestamptz; r public.referrals%rowtype;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select p.is_adult_confirmed and p.username is not null into ok from public.profiles p where p.id = uid for update;
  if not found then raise exception 'No profile for this user' using errcode = 'P0002'; end if;
  select u.created_at into made from auth.users u where u.id = uid;
  select g.finished_at into played from private.first_game g where g.user_id = uid;

  if exists (select 1 from public.transactions t where t.user_id = uid and t.kind = 'welcome') then welcome := 'done';
  elsif played is null then welcome := 'play';
  elsif not ok or made > now() - interval '10 minutes' then welcome := 'wait';
  else
    insert into public.transactions (user_id, kind, amount, note) values (uid, 'welcome', 30, 'Welcome gift');
    welcome := 'paid';
  end if;

  select * into r from public.referrals q where q.invitee = uid and q.paid_at is null;
  if found then
    if r.played_at is null then invite := 'play';
    elsif private.pay_referral(uid) then invite := 'paid';
    elsif made > now() - interval '61 minutes' then invite := 'wait';
    end if;
  end if;
  return jsonb_build_object('welcome', welcome, 'invite', invite);
end $$;

-- ─── 4. Delete my account ────────────────────────────────────────────────────
/** What the law asks to keep about a sale, with nothing in it that points to a person. */
create table if not exists private.old_payments (
  ref text primary key, package_id text, price_php int, coins int, status text, created_at timestamptz, handled_at timestamptz
);
alter table private.old_payments enable row level security;

/** Accounts that are being deleted right now. Their owner may remove payment screenshots for 15 minutes. */
create table if not exists private.leaving (
  user_id uuid primary key references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
alter table private.leaving enable row level security;

create or replace function private.is_leaving() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.leaving l where l.user_id = auth.uid() and l.at > now() - interval '15 minutes');
$$;
drop policy if exists receipts_select_leaving on storage.objects;
create policy receipts_select_leaving on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_leaving()));
drop policy if exists receipts_delete_leaving on storage.objects;
create policy receipts_delete_leaving on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_leaving()));

create or replace function private.may_leave(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if exists (select 1 from public.admins a where a.user_id = uid) then
    raise exception 'Admin accounts cannot be deleted here.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.payment_requests r where r.user_id = uid and r.status = 'pending' and r.claimed_at is not null) then
    raise exception 'A payment is still being checked. Wait for it, or cancel it in the Shop first.' using errcode = 'P0001';
  end if;
end $$;

create or replace function public.begin_delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.may_leave(auth.uid());
  insert into private.leaving (user_id) values (auth.uid()) on conflict (user_id) do update set at = now();
end $$;

-- The record of important actions cannot be changed, except to take a deleted player's name out of it.
create or replace function private.audit_log_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and current_setting('tagai.forget', true) = 'on' then return new; end if;
  raise exception 'The audit log cannot be changed' using errcode = '42501';
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  perform private.may_leave(uid);
  if not private.is_leaving() then raise exception 'Start again from Settings.' using errcode = 'P0001'; end if;
  if exists (select 1 from storage.objects o where o.bucket_id in ('avatars', 'receipts') and (storage.foldername(o.name))[1] = uid::text) then
    raise exception 'Your photos could not be removed. Try again.' using errcode = 'P0001';
  end if;
  insert into private.old_payments (ref, package_id, price_php, coins, status, created_at, handled_at)
    select r.ref, r.package_id, r.price_php, r.coins, r.status, r.created_at, r.handled_at from public.payment_requests r
     where r.user_id = uid and r.status = 'paid' on conflict (ref) do nothing;
  -- Everything else about the player hangs on this row and goes with it.
  delete from auth.users u where u.id = uid;
  perform set_config('tagai.forget', 'on', true);
  update public.audit_log a set
    actor_label  = case when a.actor_id = uid then 'deleted player' else a.actor_label end,
    target_label = case when a.target_id = uid then 'deleted player' else a.target_label end,
    summary      = case when a.area = 'payment' then a.summary else 'Removed with the account' end,
    meta         = case when a.area = 'payment' then a.meta else '{}'::jsonb end,
    actor_id     = case when a.actor_id = uid then null else a.actor_id end,
    target_id    = case when a.target_id = uid then null else a.target_id end
  where a.actor_id = uid or a.target_id = uid;
  perform set_config('tagai.forget', 'off', true);
  perform private.audit('player.deleted', null, 'A player deleted their account', null, '{}'::jsonb, null);
  perform private.count_one('deleted');
end $$;

-- ─── 5. Crash log ────────────────────────────────────────────────────────────
create table if not exists private.app_errors (
  id bigint generated always as identity primary key,
  finger text not null unique,
  message text not null, place text not null, spot text not null, build text not null, device text not null,
  hits int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
alter table private.app_errors enable row level security;

/** Crashes can happen before sign in, so anyone may send one. The same crash only adds to a number, and new ones are capped. */
create or replace function public.log_error(p_message text, p_place text, p_spot text, p_build text, p_device text) returns void
language plpgsql security definer set search_path = '' as $$
declare m text; pl text; sp text; b text; d text; f text;
begin
  -- Emails and long numbers never belong in here, whatever the app sends.
  m  := left(regexp_replace(regexp_replace(coalesce(p_message, ''), '[^\s@]+@[^\s@]+', '(email)', 'g'), '\d{5,}', '(number)', 'g'), 300);
  pl := left(regexp_replace(coalesce(p_place, ''), '[?#].*$', ''), 80);
  sp := left(coalesce(p_spot, ''), 300);
  b  := left(coalesce(p_build, ''), 20);
  d  := left(coalesce(p_device, ''), 60);
  if btrim(m) = '' then return; end if;
  f := md5(m || '|' || pl || '|' || b);
  update private.app_errors e set hits = least(e.hits + 1, 1000000), last_at = now() where e.finger = f;
  if found then return; end if;
  delete from private.app_errors e where e.last_at < now() - interval '60 days';
  if (select count(*) from private.app_errors) >= 500 or (select count(*) from private.app_errors e where e.first_at > now() - interval '1 hour') >= 40 then return; end if;
  insert into private.app_errors (finger, message, place, spot, build, device) values (f, m, pl, sp, b, d) on conflict (finger) do nothing;
end $$;

create or replace function public.admin_errors() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'message', e.message, 'place', e.place, 'spot', e.spot, 'build', e.build, 'device', e.device, 'hits', e.hits, 'firstAt', e.first_at, 'lastAt', e.last_at) order by e.last_at desc)
    from (select * from private.app_errors order by last_at desc limit 100) e), '[]'::jsonb);
end $$;

create or replace function public.admin_clear_error(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  delete from private.app_errors e where p_id is null or e.id = p_id;
end $$;

-- ─── 6. Stats for Admin ──────────────────────────────────────────────────────
create or replace function public.admin_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare days int := greatest(1, least(coalesce(p_days, 30), 365)); today date := (now() at time zone 'Asia/Manila')::date; since date; t0 timestamptz;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  since := today - (days - 1);
  t0 := since::timestamp at time zone 'Asia/Manila';
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d::date,
        'signups', (select count(*) from auth.users u where (u.created_at at time zone 'Asia/Manila')::date = d::date),
        'started', coalesce((select c.n from private.counts c where c.day = d::date and c.what = 'start'), 0),
        'finished', coalesce((select c.n from private.counts c where c.day = d::date and c.what = 'finish'), 0)) order by d)
      from generate_series(since::timestamp, today::timestamp, interval '1 day') d),
    'steps', (select jsonb_build_object(
        'accounts', count(*),
        'named', count(*) filter (where p.username is not null),
        'adult', count(*) filter (where p.username is not null and p.is_adult_confirmed),
        'started', count(*) filter (where g.started_at is not null),
        'finished', count(*) filter (where g.finished_at is not null))
      from auth.users u join public.profiles p on p.id = u.id left join private.first_game g on g.user_id = u.id where u.created_at >= t0),
    'ends', (select coalesce(jsonb_object_agg(x.what, x.n), '{}'::jsonb) from (select c.what, sum(c.n) n from private.counts c where c.day >= since and c.what like '%:%' group by 1) x),
    'left', (select coalesce(sum(c.n), 0) from private.counts c where c.day >= since and c.what = 'quit'),
    'deleted', (select coalesce(sum(c.n), 0) from private.counts c where c.day >= since and c.what = 'deleted'),
    'decks', (select coalesce(jsonb_agg(jsonb_build_object('id', x.item_id, 'n', x.n) order by x.n desc, x.item_id), '[]'::jsonb)
      from (select o.item_id, count(*) n from public.owned_items o join public.shop_items s on s.id = o.item_id where s.kind = 'deck' and o.created_at >= t0 group by 1) x));
end $$;

-- ─── Who may call what ───────────────────────────────────────────────────────
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.pronamespace::regnamespace::text as ns, p.proname from pg_proc p where
      (p.pronamespace = 'public'::regnamespace and p.proname in ('redeem_code', 'claim_referral', 'report_post', 'count_game', 'claim_rewards', 'begin_delete_account', 'delete_my_account', 'log_error', 'admin_errors', 'admin_clear_error', 'admin_stats'))
   or (p.pronamespace = 'private'::regnamespace and p.proname in ('allow', 'profile_rename_limit', 'marks_limit', 'posts_limit', 'file_room', 'count_one', 'is_leaving', 'may_leave', 'handle_new_user', 'audit_log_immutable'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    -- The storage rules run as the player, so those two helpers must be callable. They only ever answer about the caller.
    if f.ns = 'public' or f.proname in ('file_room', 'is_leaving') then execute format('grant execute on function %s to authenticated', f.sig); end if;
    if f.proname = 'log_error' then execute format('grant execute on function %s to anon', f.sig); end if;
  end loop;
end $$;
revoke all on private.hits, private.counts, private.first_game, private.old_payments, private.leaving, private.app_errors from public, anon, authenticated;
