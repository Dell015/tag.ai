/** The Monthly deck in Admin (migration 050). Only admins get an answer. */
import { getBrowserClient } from '@/lib/supabase/browser';
import type { Result } from '@/lib/supabase/account';

const text = (e: { message?: string } | null | undefined): string => {
  const m = typeof e?.message === 'string' ? e.message.trim() : '';
  return !m || /^[{[]/.test(m) ? 'Something went wrong. Try again.' : m;
};
const noClient = { ok: false, error: 'Not connected' } as const;

export const MONTHLY_MIN = 10;
export const MONTHLY_MAX = 30;

export interface MonthlyPost { id: string; body: string; kind: string; deckId: string; name: string; createdAt: string; older: boolean; cheers: number; /** Cheers that count: not the writer's, and from accounts at least a week old. */ counted: number }
export interface MonthlyState { month: string; published: boolean; editions: number; last: string | null; live: { id: string; text: string; by: string | null }[]; posts: MonthlyPost[] }
export interface MonthlyPick { post: string; text: string; topics: string[] }

export async function adminMonthly(month: string | null): Promise<Result<MonthlyState>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_monthly' as never, { p_month: month } as never);
  return error || !data ? { ok: false, error: text(error) } : { ok: true, data: data as unknown as MonthlyState };
}

export async function adminPublishMonthly(month: string, cards: MonthlyPick[], coins: number): Promise<Result<{ cards: number; writers: number }>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_publish_monthly' as never, { p_month: month, p_cards: cards, p_coins: coins } as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: data as unknown as { cards: number; writers: number } };
}
