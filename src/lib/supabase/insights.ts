/** Admin only: the crash log and the simple counts (migration 047). The server checks that the caller is an admin. */
import { getBrowserClient } from '@/lib/supabase/browser';
import type { Result } from '@/lib/supabase/account';

const text = (e: { message?: string } | null | undefined): string => {
  const m = typeof e?.message === 'string' ? e.message.trim() : '';
  return !m || /^[{[]/.test(m) ? 'Something went wrong. Try again.' : m;
};
const noClient = { ok: false, error: 'Not connected' } as const;

export interface AppError { id: number; message: string; place: string; spot: string; build: string; device: string; hits: number; firstAt: string; lastAt: string }

export async function adminErrors(): Promise<Result<AppError[]>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_errors' as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: (data ?? []) as unknown as AppError[] };
}

/** Removes one crash from the list, or all of them when no id is given. */
export async function adminClearError(id: number | null): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_clear_error' as never, { p_id: id } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

export interface Stats {
  days: { day: string; signups: number; started: number; finished: number }[];
  steps: { accounts: number; named: number; adult: number; started: number; finished: number };
  /** "finish:10-19" is how many games ended after 10 to 19 cards, "quit:10-19" how many were left without a recap. */
  ends: Record<string, number>;
  left: number; deleted: number;
  decks: { id: string; n: number }[];
}

export async function adminStats(days: number): Promise<Result<Stats>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_stats' as never, { p_days: days } as never);
  return error || !data ? { ok: false, error: text(error) } : { ok: true, data: data as unknown as Stats };
}
