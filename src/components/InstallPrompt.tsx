'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { InstallWindow, useInstall } from '@/components/InstallWindow';
import { INSTALL_KEY, askedAfterGame, isAfterGame, shouldAsk } from '@/lib/install';
import { useIntroStore } from '@/stores/intro-store';
import { useHydrated } from '@/lib/hydration';

/** Never on top of a game, a payment, or a page someone opened to read. */
const QUIET = ['/game', '/legal', '/help', '/shop', '/join', '/r/', '/me/'];
const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };

/**
 * Asks people who opened the link in a browser to add TagAi to their Home Screen (D100): once on opening, and again
 * on Home after a game if they said not now. Placed once, in the root layout.
 */
export function InstallPrompt() {
  const hydrated = useHydrated();
  const path = usePathname();
  const introOn = useIntroStore((s) => s.variant !== null);
  const install = useInstall();
  const { way, ready } = install;
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);

  const quiet = QUIET.some((p) => path.startsWith(p));
  // Android has a one-tap install, but the browser only offers it after a tap and about 30 seconds on the page. Asking
  // sooner means a list of steps nobody follows, so the question waits for it, and then for Home, not the sign-up form (D104).
  const tooEarly = way === 'android' && (!ready || path !== '/');
  useEffect(() => {
    const after = path === '/' && isAfterGame();
    if (!hydrated || introOn || quiet || way === 'installed' || way === 'none' || (!after && (asked || tooEarly))) return;
    const t = window.setTimeout(() => {
      setAsked(true);
      askedAfterGame();
      if (after ? read(INSTALL_KEY) !== 'done' : shouldAsk(read(INSTALL_KEY), Date.now())) setOpen(true);
    }, 900);
    return () => window.clearTimeout(t);
  }, [hydrated, asked, introOn, quiet, tooEarly, way, path]);

  return <InstallWindow {...install} open={open} onClose={() => setOpen(false)} />;
}
