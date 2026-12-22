'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Button, Icon, Sheet, toast } from '@/components/ui';
import { INSTALL_KEY, installEvent, installWay, onInstallChange, shouldAsk, type InstallWay } from '@/lib/install';
import { REF_KEY } from '@/lib/supabase/referral';
import { useIntroStore } from '@/stores/intro-store';
import { useHydrated } from '@/lib/hydration';

/** Never on top of a game, a payment, or a page someone opened to read. */
const QUIET = ['/game', '/legal', '/help', '/shop', '/join', '/r/', '/me/'];
const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const save = (v: string) => { try { window.localStorage.setItem(INSTALL_KEY, v); } catch { /* private mode */ } };

/**
 * Asks people who opened the link in a browser to add TagAi to their Home Screen (D100): once on opening, and again
 * after a game if they said not now. Without `after` it is the one on opening, placed in the root layout.
 */
export function InstallPrompt({ after }: { after?: 'game' }) {
  const hydrated = useHydrated();
  const path = usePathname();
  const introOn = useIntroStore((s) => s.variant !== null);
  const [way, setWay] = useState<InstallWay>('none');
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const [canAsk, setCanAsk] = useState(false);
  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    setWay(installWay(navigator.userAgent, standalone, navigator.maxTouchPoints));
    setRefCode(read(REF_KEY));
    const sync = () => setCanAsk(!!installEvent());
    sync();
    return onInstallChange(sync);
  }, []);

  const quiet = !after && QUIET.some((p) => path.startsWith(p));
  useEffect(() => {
    if (!hydrated || asked || introOn || quiet || way === 'installed' || way === 'none') return;
    const t = window.setTimeout(() => {
      setAsked(true);
      if (after ? read(INSTALL_KEY) !== 'done' : shouldAsk(read(INSTALL_KEY), Date.now())) setOpen(true);
    }, after ? 4000 : 900);
    return () => window.clearTimeout(t);
  }, [hydrated, asked, introOn, quiet, way, after]);

  const later = () => { setOpen(false); save(String(Date.now())); };
  const have = () => { setOpen(false); save('done'); };
  const install = async () => {
    const e = installEvent();
    if (!e) return;
    setOpen(false);
    await e.prompt();
    const { outcome } = await e.userChoice;
    save(outcome === 'accepted' ? 'done' : String(Date.now()));
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin); toast('Link copied', { tone: 'ok' }); } catch { toast('Could not copy the link.', {}); }
  };

  const step = 'flex items-center gap-3 rounded-xl border-2 border-line px-3 py-2.5 text-lg font-bold';
  const steps: { icon: 'share' | 'plus' | 'check' | 'more'; text: string }[] = way === 'ios'
    ? [{ icon: 'share', text: 'Tap Share. In some browsers it is behind the three dots.' }, { icon: 'plus', text: 'Choose Add to Home Screen.' }, { icon: 'check', text: 'Tap Add, then open TagAi from the icon.' }]
    : way === 'inapp'
      ? [{ icon: 'more', text: 'Tap the menu in the corner.' }, { icon: 'share', text: 'Choose Open in browser.' }, { icon: 'plus', text: 'Then add TagAi to your Home Screen.' }]
      : [{ icon: 'more', text: 'Open the browser menu.' }, { icon: 'plus', text: 'Choose Install app or Add to Home screen.' }, { icon: 'check', text: 'Confirm, then open TagAi from the icon.' }];

  return (
    <Sheet open={open} onClose={later} title={way === 'inapp' ? 'Open in your browser' : 'Install TagAi'}>
      <p className="text-lg text-muted">Opens full screen and works offline.</p>
      {!canAsk && (
        <ol className="mt-5 space-y-2">
          {steps.map((s, i) => (
            <li key={s.text} className={step}>
              <span aria-hidden className="sign w-5 shrink-0 text-center text-muted">{i + 1}</span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-onaccent"><Icon name={s.icon} size={20} /></span>
              <span className="leading-snug">{s.text}</span>
            </li>
          ))}
        </ol>
      )}
      {/* The icon opens with empty storage on an iPhone, so an invite would be lost without this. */}
      {!after && way === 'ios' && refCode && <p className="mt-4 text-base text-muted">Your invite code is <b className="text-text">{refCode}</b>. After you sign up, type it in Me, Redeem a code.</p>}
      <div className="mt-5 space-y-3 pb-2">
        {canAsk ? <Button size="lg" full onClick={() => void install()}>Install TagAi</Button>
          : way === 'inapp' ? <Button size="lg" full onClick={() => void copy()}>Copy link</Button>
          : <Button full variant="secondary" onClick={have}>I have it</Button>}
        <Button full variant="secondary" onClick={later}>Not now</Button>
      </div>
    </Sheet>
  );
}
