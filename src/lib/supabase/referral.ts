/** Invite a friend: 30 coins each when the friend has played their first game (migration 025). */
import { getBrowserClient } from '@/lib/supabase/browser';

export const REF_KEY = 'tagai-ref';
export const REFERRAL_COINS = 30;

/** Null when the server could not be reached, so the code is kept and tried again later. */
export async function claimReferral(code: string): Promise<boolean | null> {
  const sb = getBrowserClient();
  if (!sb) return null;
  const { data, error, status } = await sb.rpc('claim_referral' as never, { p_code: code } as never);
  return error && status === 0 ? null : data === true;
}

export async function myReferrals(): Promise<{ code: string; joined: number; paid: number } | null> {
  const sb = getBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('my_referrals' as never);
  return error || !data ? null : (data as unknown as { code: string; joined: number; paid: number });
}
