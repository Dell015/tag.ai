/** Reporting players and moderating profile photos (migration 031). */
import { getBrowserClient } from '@/lib/supabase/browser';
import type { Result } from '@/lib/supabase/account';

const text = (e: { message?: string } | null | undefined): string => {
  const m = typeof e?.message === 'string' ? e.message.trim() : '';
  return !m || /^[{[]/.test(m) ? 'Something went wrong. Try again.' : m;
};
const noClient = { ok: false, error: 'Not connected' } as const;

export const REPORT_REASONS = ['Rude or hateful', 'Bullying or harassment', 'Spam or fake', 'Not a real name'] as const;

export async function reportPlayer(userId: string, kind: 'player' | 'photo', reason: string | null, postId?: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('report_player' as never, { p_user: userId, p_kind: kind, p_reason: reason, p_post: postId ?? null } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

export interface ReportedPlayer { userId: string; name: string; avatar: string; code: string; reports: number; photoReported: boolean; reasons: string[]; latest: string; postBody: string | null }

export async function adminPlayerReports(): Promise<Result<ReportedPlayer[]>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_player_reports' as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: (data ?? []) as unknown as ReportedPlayer[] };
}

export interface PhotoPlayer { userId: string; name: string; avatar: string; createdAt: string }

export async function adminPhotos(offset = 0): Promise<Result<PhotoPlayer[]>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_photos' as never, { p_limit: 60, p_offset: offset } as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: (data ?? []) as unknown as PhotoPlayer[] };
}

/** Puts the player back on a colour, then deletes their stored photo files. No message is sent to the player. */
export async function adminRemovePhoto(userId: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_resolve_player' as never, { p_user: userId, p_action: 'remove_photo' } as never);
  if (error) return { ok: false, error: text(error) };
  const { data: files } = await sb.storage.from('avatars').list(userId);
  if (files?.length) await sb.storage.from('avatars').remove(files.map((f) => `${userId}/${f.name}`));
  return { ok: true };
}

export async function adminDismissReports(userId: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_resolve_player' as never, { p_user: userId, p_action: 'dismiss' } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

// ─── Reported game cards (migration 045) ─────────────────────────────────────

/** Sends a card from a running game to Admin, Queue. The text goes along, so a card from an older app still makes sense. */
export async function reportCard(cardId: string, body: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('report_card' as never, { p_card: cardId, p_text: body.slice(0, 300) } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

export interface ReportedCard { cardId: string; text: string; reports: number; latest: string; live: boolean }

export async function adminCardReports(): Promise<Result<ReportedCard[]>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_card_reports' as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: (data ?? []) as unknown as ReportedCard[] };
}

/** Clears the reports on a card, and takes the card out of the game when `retire` is true. */
export async function adminResolveCard(cardId: string, retire: boolean): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_resolve_card' as never, { p_card: cardId, p_retire: retire } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

// ─── Players and blocking (migration 048) ────────────────────────────────────

export const BLOCK_REASONS = ['Rude or hateful', 'Bullying or harassment', 'Spam', 'Fake payments', 'Coin farming', 'Under 18'] as const;

export interface AdminPlayer {
  userId: string; name: string | null; avatar: string; code: string; email: string; createdAt: string;
  coins: number; admin: boolean; reports: number; posts: number; blockedAt: string | null; reason: string | null;
}

/** By nickname, email or code. Empty text lists blocked players, then the newest accounts. */
export async function adminFindPlayers(query: string): Promise<Result<AdminPlayer[]>> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { data, error } = await sb.rpc('admin_find_players' as never, { p_q: query.trim().slice(0, 80) || null } as never);
  return error ? { ok: false, error: text(error) } : { ok: true, data: (data ?? []) as unknown as AdminPlayer[] };
}

/** Signs the player out everywhere, hides their cards and keeps them out. They see the reason. */
export async function adminBlockPlayer(userId: string, reason: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_block_player' as never, { p_user: userId, p_reason: reason } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}

export async function adminUnblockPlayer(userId: string): Promise<Result> {
  const sb = getBrowserClient();
  if (!sb) return noClient;
  const { error } = await sb.rpc('admin_unblock_player' as never, { p_user: userId } as never);
  return error ? { ok: false, error: text(error) } : { ok: true };
}
