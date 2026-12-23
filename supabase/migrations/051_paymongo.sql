-- 051: automatic payments through PayMongo. Run after 048. Safe to run twice.
--   Adds what the two server functions need (supabase/functions/create-checkout and paymongo-webhook). Nothing changes for
--   players until those are deployed with keys and NEXT_PUBLIC_PAYMONGO is set: docs/PAYMONGO_SETUP.md.
--   The QR way of paying stays exactly as it is.

alter table public.payment_requests add column if not exists via text not null default 'qr';
alter table public.payment_requests add column if not exists checkout_id text;
alter table public.payment_requests add column if not exists checkout_url text;
alter table public.payment_requests add column if not exists payment_id text;
alter table public.payment_requests drop constraint if exists payment_requests_via_check;
alter table public.payment_requests add constraint payment_requests_via_check check (via in ('qr', 'paymongo'));
create unique index if not exists payment_requests_checkout_id on public.payment_requests (checkout_id);
create unique index if not exists payment_requests_payment_id on public.payment_requests (payment_id);

/** The payment page was made: remember it. An older page the same player never paid is closed here, so they do not pile up. */
create or replace function public.paymongo_attach(p_id uuid, p_user uuid, p_session text, p_url text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_session is null or p_session !~ '^cs_[A-Za-z0-9_]{6,100}$' or p_url is null or p_url !~ '^https://([a-z0-9-]+\.)*paymongo\.com/' then raise exception 'Not a PayMongo page' using errcode = '22023'; end if;
  update public.payment_requests r set via = 'paymongo', checkout_id = p_session, checkout_url = p_url
  where r.id = p_id and r.user_id = p_user and r.status = 'pending' and r.checkout_id is null;
  if not found then raise exception 'No request to attach to' using errcode = 'P0002'; end if;
  update public.payment_requests r set status = 'cancelled', handled_at = now()
  where r.user_id = p_user and r.id <> p_id and r.via = 'paymongo' and r.status = 'pending';
end $$;

/**
 * PayMongo says the money arrived. Adds the coins once and answers: paid, already, unknown (no such page) or amount (less than
 * the price). Money that arrives for a request that was cancelled still gives its coins, because it was really paid.
 */
create or replace function public.paymongo_paid(p_session text, p_payment text, p_centavos int) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.payment_requests%rowtype; info jsonb := jsonb_build_object('session', p_session, 'payment', p_payment, 'centavos', p_centavos);
begin
  select * into r from public.payment_requests q where q.checkout_id = p_session for update;
  if not found then
    perform private.audit('payment.problem', null, 'PayMongo payment ' || coalesce(p_payment, '?') || ' has no request here. Look it up in PayMongo.', p_centavos / 100.0, info);
    return 'unknown';
  end if;
  if r.status = 'paid' then return 'already'; end if;
  if p_payment is null or p_centavos is null or p_centavos < r.price_php * 100 then
    perform private.audit('payment.problem', r.user_id, r.ref || ': PayMongo got P' || coalesce(p_centavos, 0) / 100.0 || ', the price is P' || r.price_php || '. No coins added.', coalesce(p_centavos, 0) / 100.0, info);
    return 'amount';
  end if;
  insert into public.transactions (user_id, kind, amount, note) values (r.user_id, 'topup', r.coins, 'Payment ' || r.ref);
  update public.payment_requests q set status = 'paid', handled_at = now(), handled_by = null, payment_id = p_payment, reject_reason = null where q.id = r.id;
  insert into public.messages (user_id, title, body) values (r.user_id, 'Coins added', r.coins || ' coins are in your wallet. Thank you for playing TagAi. Reference ' || r.ref || '.');
  return 'paid';
end $$;

-- The two lists now say how a request is paid. Their columns changed, so they are made again.
drop function if exists public.my_payment_requests();
create function public.my_payment_requests()
returns table (id uuid, ref text, price_php integer, coins integer, status text, created_at timestamptz, reject_reason text, handled_at timestamptz, via text, checkout_url text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.ref, r.price_php, r.coins, r.status, r.created_at, r.reject_reason, r.handled_at, r.via, r.checkout_url
  from public.payment_requests r where r.user_id = (select auth.uid()) order by r.created_at desc limit 10;
$$;

drop function if exists public.admin_payment_requests();
create function public.admin_payment_requests()
returns table (id uuid, ref text, email text, username text, price_php integer, coins integer, status text, created_at timestamptz, receipt_path text, claimed_at timestamptz, reject_reason text, via text, payment_id text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select r.id, r.ref, u.email::text, p.username, r.price_php, r.coins, r.status, r.created_at, r.receipt_path, r.claimed_at, r.reject_reason, r.via, r.payment_id
    from public.payment_requests r
    join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = r.user_id
    where (r.status = 'pending' and (r.via = 'qr' or r.created_at > now() - interval '7 days')) or r.handled_at > now() - interval '7 days'
    order by (r.status = 'pending') desc, (r.claimed_at is not null) desc, coalesce(r.claimed_at, r.created_at) asc, r.created_at desc limit 100;
end $$;

-- ─── Who may call what ───────────────────────────────────────────────────────
-- The two paymongo functions add coins, so only the server key may call them. No player and no visitor can.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('paymongo_attach', 'paymongo_paid', 'my_payment_requests', 'admin_payment_requests')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'paymongo%' then execute format('grant execute on function %s to service_role', f.sig);
    else execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
