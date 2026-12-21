-- 040 (2026-12-21): lets the notify-payment Edge Function check the shared secret against Vault,
-- so the secret lives in one place and nobody has to copy it into the function's settings (D89).
create or replace function public.notify_secret_ok(p text)
returns boolean language sql security definer set search_path = '' stable as $$
  select coalesce(p is not null and length(p) > 20
    and p = (select decrypted_secret from vault.decrypted_secrets where name = 'notify_payment_secret'), false);
$$;
revoke all on function public.notify_secret_ok(text) from public, anon, authenticated;
grant execute on function public.notify_secret_ok(text) to service_role;
