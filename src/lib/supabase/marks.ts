/** Likes and trashed cards of the signed-in player. What cannot be sent now waits in the outbox (see lib/outbox). */
import { putInOutbox } from '@/lib/outbox';
import { setCardMark } from '@/lib/supabase/account';
import { useAccountStore } from '@/stores/account-store';

export function markCard(who: string | undefined, table: 'saved_cards' | 'trashed_cards', id: string, on: boolean): void {
  const { status } = useAccountStore.getState();
  if (status === 'off' || status === 'signedOut') return;
  const later = () => { if (who) putInOutbox({ t: 'mark', table, id, on, who }); };
  if (status !== 'signedIn') { later(); return; }
  void Promise.resolve(setCardMark(table, id, on)).then((r) => { if (r && !r.ok) later(); });
}
