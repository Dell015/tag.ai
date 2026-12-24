'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Copy as Tabs, Ellipsis, RotateCw, Share, SquarePlus, createLucideIcon, type LucideIcon } from 'lucide-react';
import { Button, Icon, Sheet } from '@/components/ui';
import { cn } from '@/lib/cn';
import { copyAppLink } from '@/lib/copy-link';
import { INSTALL_KEY, installEvent, installNow, installWay, iosStart, onInstallChange, type InstallWay, type IosStart } from '@/lib/install';
import { REF_KEY } from '@/lib/supabase/referral';

const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const save = (v: string) => { try { window.localStorage.setItem(INSTALL_KEY, v); } catch { /* private mode */ } };

/** How this phone adds the icon. `ready`: the browser has its own one-tap window waiting (Android). */
export interface InstallState { way: InstallWay; start: IosStart; ready: boolean }
export function useInstall(): InstallState {
  const [phone, setPhone] = useState<{ way: InstallWay; start: IosStart }>({ way: 'none', start: 'other' });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    setPhone({ way: installWay(navigator.userAgent, standalone, navigator.maxTouchPoints), start: iosStart(navigator.userAgent, navigator.maxTouchPoints) });
    const sync = () => setReady(!!installEvent());
    sync();
    return onInstallChange(sync);
  }, []);
  return { ...phone, ready };
}

/** Safari's page menu: a small page with two lines of text under it. */
const PageMenu = createLucideIcon('PageMenu', [['rect', { x: '5', y: '3.5', width: '14', height: '7.5', rx: '2', key: 'page' }], ['path', { d: 'M5 15.5h14', key: 'line' }], ['path', { d: 'M5 20h14', key: 'line2' }]]);

const SHARE = { icon: Share, text: 'Tap Share' };
const MORE = { icon: ChevronDown, text: 'Tap View More, or scroll down' };
const ADD = { icon: SquarePlus, text: 'Tap Add to Home Screen, then Add' };
/** The taps after the first one. The words are the ones on the iPhone. */
const GUIDE: Record<IosStart, { first: string; icon: LucideIcon; then: { icon: LucideIcon; text: string }[]; note?: string }> = {
  menu: { first: 'Tap this in the address bar', icon: PageMenu, then: [SHARE, MORE, ADD], note: 'Share is already showing? Start at step 2.' },
  dots: { first: 'Tap the three dots', icon: Ellipsis, then: [SHARE, MORE, ADD], note: 'Share is already showing? Start at step 2.' },
  share: { first: 'Tap Share in the bottom bar', icon: Share, then: [{ icon: ChevronDown, text: 'Scroll down the list' }, ADD] },
  chrome: { first: 'Tap Share by the address', icon: Share, then: [MORE, ADD] },
  ipad: { first: 'Tap Share at the top', icon: Share, then: [MORE, ADD] },
  other: { first: 'Open the browser menu', icon: Ellipsis, then: [SHARE, MORE, ADD], note: 'Not there? Open TagAi in Safari.' },
};

function Row({ n, icon: I, children }: { n: number; icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex min-h-[2.75rem] items-center gap-3 text-lg font-bold">
      <span aria-hidden className="sign w-4 shrink-0 text-center text-muted">{n}</span>
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-onaccent"><I size={22} strokeWidth={2.25} /></span>
      <span className="leading-snug">{children}</span>
    </span>
  );
}

/** A small picture of the browser's own bar with the right button marked, because that first button is the one people cannot find. */
function Bar({ start }: { start: IosStart }) {
  const it = (I: LucideIcon, on = false, k?: string) => <span key={k} className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', on ? 'bg-accent text-onaccent' : 'text-muted')}><I size={18} strokeWidth={2.25} /></span>;
  const site = <span className="min-w-0 flex-1 truncate text-center text-sm font-bold text-muted">{window.location.host}</span>;
  const pill = 'flex h-11 min-w-0 flex-1 items-center rounded-full border-2 border-line bg-raised px-1.5', dot = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-line bg-raised';
  if (start === 'share') return <div aria-hidden className="flex h-11 items-center justify-between rounded-xl border-2 border-line bg-raised px-3">{it(ChevronLeft)}{it(ChevronRight)}{it(Share, true)}{it(BookOpen)}{it(Tabs)}</div>;
  if (start === 'chrome' || start === 'ipad') return <div aria-hidden className="flex gap-2"><span className={pill}>{it(ChevronLeft)}{site}{it(Share, true)}</span></div>;
  return (
    <div aria-hidden className="flex gap-2">
      <span className={dot}>{it(ChevronLeft)}</span>
      <span className={pill}>{it(PageMenu, start === 'menu')}{site}{it(RotateCw)}</span>
      <span className={dot}>{start === 'dots' ? it(Ellipsis, true) : it(Tabs)}</span>
    </div>
  );
}

/** Points down at the button in Safari's own bar, which sits right under the page. */
function Arrow({ start }: { start: IosStart }) {
  if (start !== 'menu' && start !== 'dots' && start !== 'share') return null;
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 bottom-3 flex px-3', start === 'menu' ? 'justify-start pl-[8%]' : start === 'dots' ? 'justify-end' : 'justify-center')}>
      <span className={cn('nudge flex flex-col gap-1.5 text-accent', start === 'dots' ? 'items-end' : 'items-center')}>
        <span className="sign text-lg leading-none">Start here</span>
        <svg width="52" height="60" viewBox="0 0 52 60"><path d="M17 3h18v27h14L26 57 3 30h14z" fill="currentColor" stroke="rgb(var(--bg))" strokeWidth="4" strokeLinejoin="round" /></svg>
      </span>
    </div>
  );
}

/**
 * Adding TagAi to the Home Screen. Android: one button, then the phone's own question. iPhone: Apple gives websites no
 * such button, so this shows the taps for the browser in hand. It hangs from the top, because the iPhone's Share window
 * covers the lower half and would hide the steps (D104).
 */
export function InstallWindow({ open, onClose, way, start, ready }: InstallState & { open: boolean; onClose: () => void }) {
  const [refCode, setRefCode] = useState<string | null>(null);
  useEffect(() => { if (open) setRefCode(read(REF_KEY)); }, [open]);
  const later = () => { onClose(); save(String(Date.now())); };
  const done = () => { onClose(); save('done'); };

  if (way === 'ios') {
    const g = GUIDE[start];
    return (
      <Sheet open={open} onClose={later} title="Install TagAi" at="top" sticky behind={<Arrow start={start} />}>
        <ol className="space-y-1.5">
          <li className="space-y-1.5">
            <Row n={1} icon={g.icon}>{g.first}</Row>
            {open && start !== 'other' && <Bar start={start} />}
          </li>
          {g.then.map((s, i) => <li key={s.text}><Row n={i + 2} icon={s.icon}>{s.text}</Row></li>)}
        </ol>
        {g.note && <p className="mt-1.5 text-base text-muted">{g.note}</p>}
        {/* The icon opens with empty storage on an iPhone, so an invite would be lost without this. */}
        {refCode && <p className="mt-2 text-base text-muted">Your invite code is <b className="text-text">{refCode}</b>. Type it in Me, Redeem a code.</p>}
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={later}>Not now</Button>
          <Button onClick={done}>Done</Button>
        </div>
      </Sheet>
    );
  }

  const inApp = way === 'inapp', oneTap = way === 'android' && ready;
  const steps = inApp
    ? [{ icon: 'more', text: 'Tap the menu in the corner.' }, { icon: 'share', text: 'Choose Open in browser.' }, { icon: 'plus', text: 'Then add TagAi to your Home Screen.' }] as const
    : [{ icon: 'more', text: 'Open the browser menu.' }, { icon: 'plus', text: 'Choose Install app or Add to Home screen.' }, { icon: 'check', text: 'Confirm, then open TagAi from the icon.' }] as const;
  return (
    <Sheet open={open} onClose={later} title={inApp ? 'Open in your browser' : 'Install TagAi'}>
      <p className="text-lg text-muted">Opens full screen and works offline.</p>
      {!oneTap && (
        <ol className="mt-5 space-y-2">
          {steps.map((s, i) => (
            <li key={s.text} className="flex items-center gap-3 rounded-xl border-2 border-line px-3 py-2.5 text-lg font-bold">
              <span aria-hidden className="sign w-5 shrink-0 text-center text-muted">{i + 1}</span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-onaccent"><Icon name={s.icon} size={20} /></span>
              <span className="leading-snug">{s.text}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-5 space-y-3 pb-2">
        {oneTap ? <Button size="lg" full onClick={() => { onClose(); void installNow(); }}>Install TagAi</Button>
          : inApp ? <Button size="lg" full onClick={() => void copyAppLink()}>Copy link</Button>
          : <Button full variant="secondary" onClick={done}>I have it</Button>}
        <Button full variant="secondary" onClick={later}>Not now</Button>
      </div>
    </Sheet>
  );
}
