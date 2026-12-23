import { loadContent } from '@/lib/supabase/account';
import { setRemoteContent } from '@/lib/data/remote-content';
import { notBundled } from '@/lib/data/card-pool';
import { saveCards } from '@/lib/data/saved-cards';

/** Loads the cards from the database after sign in. Too few rows means something is wrong, so the bundled copies stay. */
export async function refreshContent(signedIn: boolean): Promise<void> {
  if (!signedIn) { setRemoteContent(null); return; }
  const res = await loadContent();
  if (res.ok && res.data && res.data.cards.length >= 50) { setRemoteContent(res.data); saveCards(notBundled(res.data.cards)); }
}
