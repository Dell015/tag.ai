'use client';
import Link from 'next/link';
import { Button, CoinAmount, EmptyState, Screen } from '@/components/ui';
import { formatPot } from '@/lib/game/pot';
import { WELCOME_COINS, useProfileStore } from '@/stores/profile-store';
import { useWalletStore } from '@/stores/wallet-store';
import { useAccountStore } from '@/stores/account-store';

const WHEN = new Intl.DateTimeFormat('en-PH', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function WalletPage() {
  const profile = useProfileStore((s) => s.profile)!;
  const txs = useWalletStore((s) => s.transactions);
  const mock = useAccountStore((a) => a.status === 'off');
  // Without an account server the welcome coins are only on the phone, so the row is made here. With one, the server lists it.
  const rows = mock ? [...txs, { id: 'welcome', kind: 'welcome', amount: WELCOME_COINS, note: 'Welcome gift', at: profile.createdAt }] : txs;
  // The server sends the newest 200 rows. A shorter list without a welcome row means the first game is still to come.
  const giftWaits = !mock && txs.length < 200 && !txs.some((t) => t.kind === 'welcome');
  return (
    <Screen title="Wallet" back="/me">
      <p className="text-base font-bold text-muted">Balance</p>
      <CoinAmount value={Number(formatPot(profile.coins))} className="display text-7xl" />
      {giftWaits && <p className="mt-3 rounded-xl border-2 border-line p-3 text-base font-bold">Finish your first game to get {WELCOME_COINS} coins.</p>}
      <Link href="/shop?tab=coins" className="mt-5 block"><Button size="lg" full>Get coins</Button></Link>
      <h2 className="mb-1 mt-9 text-3xl">History</h2>
      {rows.length === 0 ? <EmptyState title="No activity yet." /> : (
        <ul>
          {rows.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 border-b-2 border-line/60 py-3">
              <span className="min-w-0"><span className="block truncate text-xl font-bold">{t.note}</span><span className="text-base text-muted">{WHEN.format(t.at)}</span></span>
              <span className={`shrink-0 text-xl font-extrabold tabular-nums ${t.amount < 0 ? 'text-muted' : 'text-ok'}`}>{t.amount > 0 ? '+' : ''}{formatPot(t.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
