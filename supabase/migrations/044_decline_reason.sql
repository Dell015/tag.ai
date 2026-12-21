-- 044 (2026-12-21): declining a payment says why (D97). The reason is kept on the request, shown to the buyer
-- in the Shop and sent to their inbox with what to do next.
alter table public.payment_requests add column if not exists reject_reason text check (reject_reason is null or char_length(reject_reason) <= 400);

create or replace function public.admin_reject_payment(p_id uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.payment_requests; why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  select * into r from public.payment_requests q where q.id = p_id for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status <> 'pending' then raise exception 'Already handled'; end if;
  why := left(coalesce(why, 'We could not find this payment.'), 400);
  update public.payment_requests q set status = 'rejected', handled_at = now(), handled_by = (select auth.uid()), reject_reason = why where q.id = r.id;
  insert into public.messages (user_id, title, body) values (r.user_id, 'Payment declined: ' || r.ref,
    left('Your payment for ' || r.ref || ' (₱' || r.price_php || ' for ' || r.coins || ' coins) was declined. ' || why || ' You can try again from the Shop.', 500));
end $$;

drop function if exists public.my_payment_requests();
create or replace function public.my_payment_requests()
returns table (id uuid, ref text, price_php integer, coins integer, status text, created_at timestamptz, reject_reason text, handled_at timestamptz)
language sql security definer set search_path = '' stable as $$
  select r.id, r.ref, r.price_php, r.coins, r.status, r.created_at, r.reject_reason, r.handled_at
  from public.payment_requests r where r.user_id = (select auth.uid()) order by r.created_at desc limit 10;
$$;
revoke all on function public.my_payment_requests() from public, anon;
grant execute on function public.my_payment_requests() to authenticated;

drop function if exists public.admin_payment_requests();
create or replace function public.admin_payment_requests()
returns table (id uuid, ref text, email text, username text, price_php integer, coins integer, status text, created_at timestamptz, receipt_path text, claimed_at timestamptz, reject_reason text)
language plpgsql security definer set search_path = '' stable as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select r.id, r.ref, u.email::text, p.username, r.price_php, r.coins, r.status, r.created_at, r.receipt_path, r.claimed_at, r.reject_reason
    from public.payment_requests r
    join auth.users u on u.id = r.user_id
    left join public.profiles p on p.id = r.user_id
    where r.status = 'pending' or r.handled_at > now() - interval '7 days'
    order by (r.status = 'pending') desc, (r.claimed_at is not null) desc, coalesce(r.claimed_at, r.created_at) asc, r.created_at desc limit 100;
end $$;
revoke all on function public.admin_payment_requests() from public, anon;
grant execute on function public.admin_payment_requests() to authenticated;
