'use client';
import { Button } from '@/components/ui';
import { CONTACT_EMAIL } from '@/lib/contact';
import { useAccountStore } from '@/stores/account-store';

/** Shown once, right after a blocked player was signed out (D102). */
export function BlockedNotice() {
  const reason = useAccountStore((a) => a.blocked);
  const set = useAccountStore((a) => a.set);
  if (!reason) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Account blocked" className="fixed inset-0 z-[120] flex flex-col overflow-y-auto bg-bg px-5 safe-top safe-bottom">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <h1 className="text-5xl leading-[0.95]">Your account is blocked</h1>
        <p className="mt-5 rounded-xl border-2 border-line px-4 py-3 text-lg font-bold">{reason}</p>
        <p className="mt-4 text-lg text-muted">If you think this is wrong, email <a href={`mailto:${CONTACT_EMAIL}?subject=TagAi%20account`} className="font-bold text-text underline underline-offset-4">{CONTACT_EMAIL}</a>.</p>
        <Button size="lg" full className="mt-8" onClick={() => set({ blocked: null })}>OK</Button>
      </div>
    </div>
  );
}
