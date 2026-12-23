'use client';
import { useState } from 'react';
import { Button, Sheet, TextField } from '@/components/ui';
import { deleteAccount } from '@/lib/supabase/progress';
import { useProfileStore } from '@/stores/profile-store';
import { useShopStore } from '@/stores/shop-store';

/** Deletes the account for good. Typing the nickname first keeps a stray tap from doing it. */
export function DeleteAccount({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useProfileStore((s) => s.profile);
  const decks = useShopStore((s) => s.owned.filter((x) => x.startsWith('deck-')).length);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = profile?.username ?? '';
  const match = typed.trim().toLowerCase() === name.toLowerCase() && name !== '';
  const close = () => { if (busy) return; setTyped(''); setError(null); onClose(); };

  const run = async () => {
    if (!match || busy) return;
    setBusy(true); setError(null);
    const r = await deleteAccount();
    if (!r.ok) { setBusy(false); setError(r.error ?? 'Could not delete your account. Try again.'); return; }
    // Nothing of this account may stay on the phone, the saved game and settings included.
    try { Object.keys(window.localStorage).filter((k) => k.startsWith('tagai-') && !['tagai-install', 'tagai-age-lock'].includes(k)).forEach((k) => window.localStorage.removeItem(k)); } catch { /* private mode */ }
    window.location.replace('/welcome');
  };

  return (
    <Sheet open={open} onClose={close} title="Delete your account?">
      <p className="text-lg text-muted">This cannot be undone. You lose:</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-lg">
        <li><b>{profile?.coins ?? 0} coins</b>{decks > 0 && <> and <b>{decks} unlocked {decks === 1 ? 'deck' : 'decks'}</b></>}. Coins are not paid back.</li>
        <li>Your nickname, photo, liked cards and own decks.</li>
        <li>Cards you posted or suggested. Suggestions already in the game stay, without your name.</li>
      </ul>
      <form className="mt-5 space-y-3 pb-2" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <TextField label={`Type ${name} to confirm`} value={typed} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} error={error} onChange={(e) => { setTyped(e.target.value); setError(null); }} />
        <Button size="lg" full type="submit" variant="danger" disabled={!match || busy}>{busy ? 'Deleting' : 'Delete my account'}</Button>
        <Button full type="button" variant="secondary" disabled={busy} onClick={close}>Keep my account</Button>
      </form>
    </Sheet>
  );
}
