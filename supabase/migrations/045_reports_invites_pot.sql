-- 045 (2026-12-23, D100): reported game cards reach Admin, Queue; invites pay again; the pot is closed.
-- Run after the app update is live. Safe to run twice.

-- 1. Reported game cards ----------------------------------------------------------------------------------
-- card_reports has been there since 002, but nothing wrote to it. The app now goes through the functions below, which limit
-- reports per day, so players no longer write to the table directly.
alter table public.card_reports add column if not exists body text not null default '' check (char_length(body) <= 300);
revoke all on public.card_reports from anon, authenticated;
revoke insert (card_id, reporter_id, reason), update (resolved) on public.card_reports from authenticated;

create or replace function public.report_card(p_card text, p_text text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); known text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_card is null or p_card !~ '^[A-Za-z0-9_-]{1,60}$' then raise exception 'That card cannot be reported' using errcode = '22023'; end if;
  if (select count(*) from public.card_reports r where r.reporter_id = uid and r.created_at > now() - interval '1 day') >= 20 then
    raise exception 'You have sent many reports today. Try again tomorrow.' using errcode = 'P0001';
  end if;
  -- The words come from the database when it knows the card, so nobody can put their own text in the queue.
  select c.text into known from public.cards c where c.id = p_card;
  insert into public.card_reports (card_id, body, reporter_id)
  values (p_card, left(coalesce(known, p_text, ''), 300), uid)
  on conflict (card_id, reporter_id) do update set resolved = false, body = excluded.body, created_at = now();
end $$;

create or replace function public.admin_card_reports()
returns jsonb language plpgsql security definer set search_path = '' stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('cardId', x.card_id, 'text', x.body, 'reports', x.n, 'latest', x.latest, 'live', x.live) order by x.n desc, x.latest desc)
    from (
      select r.card_id, coalesce(max(c.text), max(r.body)) as body, count(*) as n, max(r.created_at) as latest, coalesce(bool_or(c.status = 'approved'), false) as live
      from public.card_reports r left join public.cards c on c.id = r.card_id
      where not r.resolved group by r.card_id order by n desc, latest desc limit 100
    ) x), '[]'::jsonb);
end $$;

create or replace function public.admin_resolve_card(p_card text, p_retire boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if p_retire then perform public.retire_cards(array[p_card]); end if;
  update public.card_reports r set resolved = true where r.card_id = p_card and not r.resolved;
end $$;

-- 2. Invite reward ----------------------------------------------------------------------------------------
-- Playing is free, so there is no spending left to prove a game was played. The phone says a game finished, and the
-- coins are paid once the friend's account is an hour old with a confirmed email. That makes fake accounts slower, not
-- impossible. If the first game ends sooner, the coins arrive the next time the app opens after that hour.
alter table public.referrals add column if not exists played_at timestamptz;

create or replace function private.pay_referral(p_uid uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.referrals%rowtype; me text; reward constant int := 30;
begin
  select * into r from public.referrals q where q.invitee = p_uid and q.paid_at is null and q.played_at is not null for update;
  if not found then return false; end if;
  if not exists (select 1 from auth.users u where u.id = p_uid and u.email_confirmed_at is not null and u.created_at <= now() - interval '1 hour') then return false; end if;
  if not exists (select 1 from public.profiles p where p.id = p_uid and p.is_adult_confirmed) then return false; end if;
  -- One payment at a time for each inviter, so the limit of 20 holds when several friends finish together.
  perform 1 from public.profiles p where p.id = r.inviter for update;
  if (select count(*) from public.referrals q where q.inviter = r.inviter and q.paid_at is not null) >= 20 then return false; end if;
  update public.referrals q set paid_at = now() where q.invitee = p_uid;
  insert into public.transactions (user_id, kind, amount, note) values (p_uid, 'referral', reward, 'Invite reward');
  insert into public.transactions (user_id, kind, amount, note) values (r.inviter, 'referral', reward, 'A friend you invited played their first game');
  select p.username into me from public.profiles p where p.id = p_uid;
  insert into public.messages (user_id, title, body) values
    (r.inviter, 'You earned ' || reward || ' coins', coalesce(me, 'Your friend') || ' played their first game. Thanks for inviting them.'),
    (p_uid, 'You earned ' || reward || ' coins', 'Thanks for joining through an invite. Enjoy the game.');
  return true;
end $$;
revoke all on function private.pay_referral(uuid) from public, anon, authenticated;

/* Called when a game finishes. */
create or replace function public.reward_referral()
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return false; end if;
  update public.referrals q set played_at = now() where q.invitee = uid and q.paid_at is null and q.played_at is null;
  return private.pay_referral(uid);
end $$;

/* Called when the app opens: pays a finished game that was waiting for the hour to pass. */
create or replace function public.settle_referral()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  return private.pay_referral(auth.uid());
end $$;

-- 3. The pot is closed ------------------------------------------------------------------------------------
create or replace function public.add_to_pot(p_code text, p_amount integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'Games are free now. Coins cannot be added to a game.' using errcode = '55000';
end $$;

revoke all on function public.report_card(text, text), public.admin_card_reports(), public.admin_resolve_card(text, boolean), public.reward_referral(), public.settle_referral() from public, anon;
grant execute on function public.report_card(text, text), public.admin_card_reports(), public.admin_resolve_card(text, boolean), public.reward_referral(), public.settle_referral() to authenticated;
