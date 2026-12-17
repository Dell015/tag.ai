-- 037 (2026-11-05): I have paid is saved on the server, and the admin sees those requests first.
-- Also adds the indexes and primary keys the performance advisor asked for.
alter table public.payment_requests add column if not exists claimed_at timestamptz;
create index if not exists payment_requests_package_idx on public.payment_requests (package_id);

-- The player taps I have paid: mark the request so the admin sees it first. Own pending requests only.
create or replace function public.claim_payment(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  update public.payment_requests r set claimed_at = coalesce(r.claimed_at, now())
  where r.id = p_id and r.user_id = uid and r.status = 'pending';
  if not found then raise exception 'Nothing to mark as paid' using errcode = 'P0002'; end if;
end $$;
revoke all on function public.claim_payment(uuid) from public, anon;
grant execute on function public.claim_payment(uuid) to authenticated;

-- A receipt counts as saying it is paid.
create or replace function public.attach_receipt(p_id uuid, p_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_path is null or p_path !~ ('^' || uid::text || '/' || p_id::text || '-[0-9]{10,14}\.jpg$') then
    raise exception 'Bad receipt file' using errcode = '22023';
  end if;
  update public.payment_requests r set receipt_path = p_path, claimed_at = coalesce(r.claimed_at, now())
  where r.id = p_id and r.user_id = uid and r.status = 'pending';
  if not found then raise exception 'Nothing to attach it to'; end if;
end $$;

drop function if exists public.admin_payment_requests();
create or replace function public.admin_payment_requests()
returns table (id uuid, ref text, email text, username text, price_php integer, coins integer, status text, created_at timestamptz, receipt_path text, claimed_at timestamptz)
language plpgsql security definer set search_path = '' stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select r.id, r.ref, u.email::text, p.username, r.price_php, r.coins, r.status, r.created_at, r.receipt_path, r.claimed_at
    from public.payment_requests r
    join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = r.user_id
    where r.status = 'pending' or r.handled_at > now() - interval '7 days'
    order by (r.status = 'pending') desc, (r.claimed_at is not null) desc, coalesce(r.claimed_at, r.created_at) asc, r.created_at desc limit 100;
end $$;
revoke all on function public.admin_payment_requests() from public, anon;
grant execute on function public.admin_payment_requests() to authenticated;

-- Performance advisor: foreign keys without an index, and two log tables without a primary key.
create index if not exists cards_reviewed_by_idx on public.cards (reviewed_by);
create index if not exists post_reports_reporter_idx on public.post_reports (reporter_id);
create index if not exists rooms_game_phone_idx on public.rooms (game_phone);
create index if not exists stack_cards_card_idx on public.stack_cards (card_id);
alter table public.room_join_fails add column if not exists id bigint generated always as identity;
alter table public.redeem_attempts add column if not exists id bigint generated always as identity;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.room_join_fails'::regclass and contype = 'p') then
    alter table public.room_join_fails add primary key (id);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.redeem_attempts'::regclass and contype = 'p') then
    alter table public.redeem_attempts add primary key (id);
  end if;
end $$;
