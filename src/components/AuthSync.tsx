'use client';
import { REF_KEY, REFERRAL_COINS, claimReferral } from '@/lib/supabase/referral';
import { useEffect } from 'react';
import { supabaseConfigured } from '@/lib/supabase/config';
import { getBrowserClient } from '@/lib/supabase/browser';
import { UNREACHABLE, loadAccount, loadStacks, pickingPassword, setCardMark, type AccountData } from '@/lib/supabase/account';
import { claimRewards, sendGameMoment } from '@/lib/supabase/progress';
import { flushOutbox, type Note } from '@/lib/outbox';
import { ROOMS_ON } from '@/lib/features';
import { refreshContent } from '@/lib/content-sync';
import { useStackStore } from '@/stores/stack-store';
import { useAccountStore } from '@/stores/account-store';
import { useProfileStore, WELCOME_COINS } from '@/stores/profile-store';
import { toast } from '@/stores/toast-store';
import { useWalletStore, type TxKind } from '@/stores/wallet-store';
import { useShopStore } from '@/stores/shop-store';
import { itemById } from '@/lib/data/shop-catalogue';
import { useHydrated } from '@/lib/hydration';

type Slot = 'frame' | 'back' | 'theme';

/** Puts the server's account into the local stores. The server wins: coins, owned items, saved and trashed cards. */
export function applyAccount(data: AccountData | null) {
  const account = useAccountStore.getState();
  if (!data) {
    account.set({ status: 'signedOut', userId: null, email: null, needsProfile: false, isAdmin: false, adultConfirmed: false });
    useProfileStore.setState({ profile: null, savedCardIds: [], trashedCardIds: [] });
    useWalletStore.setState({ transactions: [] });
    useShopStore.setState({ owned: [], equipped: {} });
    useStackStore.getState().setAll([]);
    return;
  }
  const needsProfile = !data.profile.username;
  account.set({ status: 'signedIn', userId: data.userId, email: data.email, needsProfile, isAdmin: data.isAdmin, adultConfirmed: data.profile.adultConfirmed });
  if (needsProfile) {
    useProfileStore.setState({ profile: null });
    return;
  }
  useProfileStore.setState({
    profile: { id: data.userId, username: data.profile.username ?? '', avatar: data.profile.avatar, coins: data.profile.coins, createdAt: data.profile.createdAt },
    savedCardIds: data.saved,
    trashedCardIds: data.trashed,
  });
  useWalletStore.setState({ transactions: data.transactions.map((t) => ({ id: t.id, kind: t.kind as TxKind, amount: t.amount, note: t.note, at: t.at })) });
  const equipped: Partial<Record<Slot, string>> = {};
  for (const id of data.equippedIds) {
    const k = itemById(id)?.kind;
    if (k === 'frame' || k === 'back' || k === 'theme') equipped[k] = id;
  }
  useShopStore.setState({ owned: data.owned, equipped });
}

/** The server did not answer: keep playing with the copy on this phone instead of treating the player as signed out. */
function goOffline() {
  const account = useAccountStore.getState();
  if (account.status === 'off' || account.status === 'signedOut') return;
  account.set({ status: 'offline', userId: account.userId ?? useProfileStore.getState().profile?.id ?? null });
}

/** When to ask for rewards again. Only a finished game that is waiting for the account to be old enough is asked about twice. */
let askAt = 0;
const REWARD_WAIT = 3 * 60_000;

const sendNote = async (n: Note): Promise<boolean> => {
  if (n.t === 'mark') return (await setCardMark(n.table, n.id, n.on)).ok;
  if (n.what === 'finish') askAt = 0;
  return sendGameMoment(n.what, n.cards);
};

/** Reloads the account from the server. Safe to call anywhere. */
export async function refreshAccount(): Promise<void> {
  if (!supabaseConfigured || pickingPassword()) return;
  // Likes and counts made without internet go first, so the fresh copy already has them.
  const me = useProfileStore.getState().profile?.id;
  if (me && navigator.onLine !== false && useAccountStore.getState().status !== 'signedOut') await flushOutbox(me, sendNote);
  const data = await loadAccount();
  if (data === UNREACHABLE) { goOffline(); return; }
  if (data?.blocked) {
    useAccountStore.getState().set({ blocked: data.blocked });
    applyAccount(null);
    await getBrowserClient()?.auth.signOut({ scope: 'local' });
    return;
  }
  applyAccount(data);
  await refreshContent(!!data);
  if (data && data.profile.username) {
    const st = await loadStacks();
    if (st.ok && st.data) useStackStore.getState().setAll(st.data);
  }
}

/** Adds the coins for a first finished game: the welcome gift, and the invite reward for a player who was invited. */
export async function checkRewards(): Promise<void> {
  askAt = Date.now() + REWARD_WAIT;
  const r = await claimRewards();
  if (!r) return;
  if (r.welcome !== 'wait' && r.invite !== 'wait') askAt = Infinity;
  if (r.welcome === 'paid') toast(`Welcome gift: ${WELCOME_COINS} coins`, { tone: 'ok' });
  if (r.invite === 'paid') toast(`Invite reward: ${REFERRAL_COINS} coins`, { tone: 'ok' });
  if (r.welcome === 'paid' || r.invite === 'paid') await refreshAccount();
}

/** Keeps the local stores in step with the Supabase session. Renders nothing. */
export function AuthSync() {
  const hydrated = useHydrated();
  useEffect(() => {
    if (!supabaseConfigured || !hydrated) return;
    const sb = getBrowserClient();
    if (!sb) return;
    void refreshAccount();
    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') void refreshAccount();
    });
    /** Runs when the app opens and every 45 seconds while it is on screen. */
    const beat = async () => {
      if (document.visibilityState !== 'visible') return;
      const st = useAccountStore.getState();
      if (st.status === 'offline') { await refreshAccount(); return; }
      if (st.status !== 'signedIn' || st.needsProfile) return;
      if (ROOMS_ON) await sb.rpc('touch_presence' as never); // Friends see you as online while the app is open.
      // Arrived through an invite link: tell the server who invited this player, once the profile exists.
      try {
        const ref = window.localStorage.getItem(REF_KEY);
        if (ref && await claimReferral(ref) !== null) window.localStorage.removeItem(REF_KEY);
      } catch { /* private mode */ }
      if (Date.now() >= askAt) await checkRewards();
    };
    void beat();
    const timer = setInterval(() => void beat(), 45000);
    const unsubAccount = useAccountStore.subscribe((st, prev) => { if (st.userId !== prev.userId) askAt = 0; if ((st.status === 'signedIn' && prev.status !== 'signedIn') || (prev.needsProfile && !st.needsProfile)) void beat(); });
    const onVisible = () => void beat();
    const onOnline = () => void refreshAccount();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', goOffline);
    return () => { sub.subscription.unsubscribe(); clearInterval(timer); unsubAccount(); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', onOnline); window.removeEventListener('offline', goOffline); };
  }, [hydrated]);
  return null;
}
