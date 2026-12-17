-- 036: close two coin holes found in QA (2026-11-05).
-- 1. refund_coins let a player take back coins they put into an online room pot after the game had started
--    (room pots are kind 'pot' too, and online games promise no refunds). Refunds now only count pots and
--    refunds from games on one phone; room pots are returned only by the room functions.
-- 2. reward_referral counted any 'pot' row as "played a game", so adding 1 coin to a pot and taking it back
--    (or spending and refunding) paid 60 coins. It now needs coins actually used: pots minus refunds below zero.

-- Notes written by the room functions (contribute_room, add_to_pot, withdraw_from_pot, refund_room_player).
create or replace function private.is_room_coin_note(n text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(n like 'Pot for room %' or n like 'Added to the pot of room %'
               or n like 'Taken back from room %' or n like 'Room % closed before the game', false)
$$;

create or replace function public.refund_coins(amount numeric, note text default null)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  uid      uuid := auth.uid();
  amt      numeric(10,2) := floor(amount);
  balance  numeric(10,2);
  spent    numeric(10,2);
  refunded numeric(10,2);
begin
  if uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if amt is null or amt <= 0 then raise exception 'refund_coins: amount must be more than 0' using errcode = '22023'; end if;
  select p.coins into balance from public.profiles p where p.id = uid for update;
  if not found then raise exception 'No profile for this user' using errcode = 'P0002'; end if;
  select coalesce(-sum(t.amount) filter (where t.kind = 'pot' and private.is_room_coin_note(t.note) is not true), 0),
         coalesce(sum(t.amount) filter (where t.kind = 'refund' and private.is_room_coin_note(t.note) is not true), 0)
    into spent, refunded
  from public.transactions t
  where t.user_id = uid and t.created_at > now() - interval '24 hours';
  if refunded + amt > spent then
    raise exception 'Refund too large: % can still be refunded', greatest(spent - refunded, 0) using errcode = 'P0001';
  end if;
  -- The note comes from the player: it must never look like a room refund, or it would escape the cap above.
  if private.is_room_coin_note(note) then note := 'Refund'; end if;
  insert into public.transactions (user_id, kind, amount, note) values (uid, 'refund', amt, note);
  return balance + amt;
end $$;

create or replace function public.reward_referral()
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.referrals%rowtype; me text; reward constant int := 30; used numeric;
begin
  if uid is null then return false; end if;
  select * into r from public.referrals where invitee = uid and paid_at is null for update;
  if not found then return false; end if;
  select coalesce(-sum(amount), 0) into used from public.transactions where user_id = uid and kind in ('pot', 'refund');
  if used < 1 then return false; end if;
  if not exists (select 1 from public.profiles where id = uid and is_adult_confirmed) then return false; end if;
  if (select count(*) from public.referrals where inviter = r.inviter and paid_at is not null) >= 20 then return false; end if;
  update public.referrals set paid_at = now() where invitee = uid;
  insert into public.transactions (user_id, kind, amount, note) values (uid, 'referral', reward, 'Invite reward');
  insert into public.transactions (user_id, kind, amount, note) values (r.inviter, 'referral', reward, 'A friend you invited played their first game');
  select username into me from public.profiles where id = uid;
  insert into public.messages (user_id, title, body) values
    (r.inviter, 'You earned ' || reward || ' coins', coalesce(me, 'Your friend') || ' played their first game. Thanks for inviting them.'),
    (uid, 'You earned ' || reward || ' coins', 'Thanks for joining through an invite. Enjoy the game.');
  return true;
end $$;
