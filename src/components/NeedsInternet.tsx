'use client';
import { useState } from 'react';
import { Button, EmptyState, Screen, Spot } from '@/components/ui';
import { refreshAccount } from '@/components/AuthSync';

/** Screens that only show what the server knows. Everything else keeps working from the copy on the phone. */
const ONLINE_ONLY: Record<string, { title: string; back?: string }> = {
  '/shop': { title: 'Shop' },
  '/cards': { title: 'Cards' },
  '/me/suggest': { title: 'Suggest a card', back: '/me' },
  '/me/referral': { title: 'Invite friends', back: '/me' },
  '/me/redeem': { title: 'Redeem a code', back: '/me' },
  '/me/inbox': { title: 'Notifications', back: '/me' },
  '/me/leaderboard': { title: 'Leaderboard', back: '/me' },
  '/me/admin': { title: 'Admin', back: '/me' },
};
export const needsInternet = (path: string): boolean => path in ONLINE_ONLY;

/** Shown in place of an online-only screen while the server cannot be reached. */
export function NeedsInternet({ path }: { path: string }) {
  const [busy, setBusy] = useState(false);
  const { title, back } = ONLINE_ONLY[path];
  return (
    <Screen title={title} back={back}>
      <EmptyState art={<Spot name="bubble" />} title="No connection" body="This page needs internet. You can still play."
        action={<Button size="lg" full disabled={busy} onClick={async () => { setBusy(true); await refreshAccount(); setBusy(false); }}>{busy ? 'Checking' : 'Try again'}</Button>} />
    </Screen>
  );
}
