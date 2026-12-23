/** Game counts, the welcome gift after a first finished game, and account deletion (migration 047). */
import { getBrowserClient } from '@/lib/supabase/browser';
import { useAccountStore } from '@/stores/account-store';
import { putInOutbox, type GameMoment } from '@/lib/outbox';
import type { Result } from '@/lib/supabase/account';

/**
 * paid: the coins were just added. wait: a game is finished, but the account is still too new.
 * play: nothing finished yet. done: given before, or there is nothing to give.
 */
export type RewardState = 'paid' | 'wait' | 'play' | 'done';
export interface Rewards { welcome: RewardState; invite: RewardState }

/** Sends one count. False means the server could not be reached. */
export async function sendGameMoment(what: GameMoment, cards: number): Promise<boolean> {
  const sb = getBrowserClient();
  if (!sb) return false;
  const { error, status } = await sb.rpc('count_game' as never, { p_what: what, p_cards: cards } as never);
  // Only a lost connection is worth trying again. A refusal from the server would be the same next time.
  return !error || status !== 0;
}

/** Counts a game that started, finished or was left early. Works without internet: the count waits on the phone. */
export async function countGame(what: GameMoment, cards = 0): Promise<void> {
  const { status, userId } = useAccountStore.getState();
  if (status === 'off' || status === 'signedOut' || !userId) return;
  if (status === 'signedIn' && await sendGameMoment(what, cards)) return;
  putInOutbox({ t: 'game', what, cards, who: userId });
}

/** Asks for the welcome coins and the invite coins, both given after a first finished game. Null when the server could not answer. */
export async function claimRewards(): Promise<Rewards | null> {
  const sb = getBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('claim_rewards' as never);
  return error || !data ? null : (data as unknown as Rewards);
}

/**
 * Deletes the signed-in account for good: first the photos and payment screenshots, then everything else.
 * The server checks that the files are really gone before it removes the account.
 */
export async function deleteAccount(): Promise<Result> {
  const sb = getBrowserClient();
  const uid = useAccountStore.getState().userId;
  if (!sb || !uid) return { ok: false, error: 'You need internet to delete your account.' };
  const text = (e: { message?: string }) => (e.message && !/^[{[]|fetch|load failed|network/i.test(e.message) ? e.message : 'Could not delete your account. Check your internet and try again.');
  const start = await sb.rpc('begin_delete_account' as never);
  if (start.error) return { ok: false, error: text(start.error) };
  for (const bucket of ['avatars', 'receipts']) {
    const { data: files, error } = await sb.storage.from(bucket).list(uid, { limit: 1000 });
    if (error) return { ok: false, error: text(error) };
    if (files.length === 0) continue;
    const gone = await sb.storage.from(bucket).remove(files.map((f) => `${uid}/${f.name}`));
    if (gone.error) return { ok: false, error: text(gone.error) };
  }
  const end = await sb.rpc('delete_my_account' as never);
  if (end.error) return { ok: false, error: text(end.error) };
  await sb.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return { ok: true };
}
