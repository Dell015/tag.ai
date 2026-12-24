/** Automatic payments through PayMongo (D102). Off until the setup in docs/PAYMONGO_SETUP.md is done. */
import { keepGameForReturn } from '@/lib/pay-return';
import { getBrowserClient } from '@/lib/supabase/browser';
import { friendly, type PaymentRequest, type Result } from '@/lib/supabase/account';

/** NEXT_PUBLIC_PAYMONGO: `on` for everyone, `test` shows the button to admins only (test keys), anything else is off. */
const MODE = process.env.NEXT_PUBLIC_PAYMONGO;
export const payOnlineSetUp = MODE === 'on' || MODE === 'test';
export const payOnlineFor = (admin: boolean): boolean => MODE === 'on' || (MODE === 'test' && admin);

/** Only PayMongo's own pages may be opened from here. */
export const isPayPage = (url: string | null | undefined): url is string => /^https:\/\/([a-z0-9-]+\.)*paymongo\.com\//.test(url ?? '');

const FAILED = 'Online payment did not start. Pay with the QR instead.';

/** Asks our server for a payment page. The price and the coins come from the database, not from this phone. */
export async function startCheckout(packageId: string): Promise<Result<{ url: string; ref: string }>> {
  const sb = getBrowserClient();
  if (!sb) return { ok: false, error: 'Not connected' };
  const { data, error } = await sb.functions.invoke('create-checkout', { body: { package: packageId } });
  if (error) {
    // The function says why in its answer: too many requests, not set up yet, and so on.
    const said = await (error as { context?: Response }).context?.json?.().catch(() => null) as { error?: unknown } | null | undefined;
    return { ok: false, error: typeof said?.error === 'string' ? friendly(said.error) : FAILED };
  }
  const d = data as { url?: string; ref?: string } | null;
  return isPayPage(d?.url) && d?.ref ? { ok: true, data: { url: d.url, ref: d.ref } } : { ok: false, error: FAILED };
}

export const openPayPage = (r: Pick<PaymentRequest, 'checkout_url'>): boolean => {
  if (!isPayPage(r.checkout_url)) return false;
  keepGameForReturn(new URLSearchParams(window.location.search).get('game'));
  window.location.assign(r.checkout_url);
  return true;
};
