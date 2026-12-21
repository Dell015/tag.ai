-- 039 (2026-12-21): email the owner when a buyer says they paid for coins, or adds a receipt (D89).
-- The trigger posts the request id to the notify-payment Edge Function with a shared secret kept in Vault.
-- pg_net sends it in the background, so a slow or failed email never blocks the buyer.
create extension if not exists pg_net;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'notify_payment_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'notify_payment_secret', 'Shared secret for the notify-payment Edge Function');
  end if;
end $$;

create or replace function public.notify_payment()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s text;
  what text;
begin
  if old.claimed_at is null and new.claimed_at is not null then what := 'paid';
  elsif old.receipt_path is null and new.receipt_path is not null then what := 'receipt';
  else return new;
  end if;
  select decrypted_secret into s from vault.decrypted_secrets where name = 'notify_payment_secret';
  if s is null then return new; end if;
  perform net.http_post(
    url := 'https://mqdwmrokvtvtexaecqdv.supabase.co/functions/v1/notify-payment',
    body := jsonb_build_object('id', new.id, 'what', what),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', s),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  return new; -- never let the email stop a payment
end $$;
revoke all on function public.notify_payment() from public, anon, authenticated;

drop trigger if exists payment_requests_notify on public.payment_requests;
create trigger payment_requests_notify
  after update of claimed_at, receipt_path on public.payment_requests
  for each row execute function public.notify_payment();
