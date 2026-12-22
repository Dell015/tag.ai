/**
 * Adding TagAi to the Home Screen (D100). Android browsers let the page open their own install prompt. iPhones do not:
 * Apple gives web pages no way to ask, and no way to see whether the icon is already there, so the app shows the steps
 * and lets the player say they have it.
 */
export interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/** `installed`: opened from the icon. `inapp`: a browser inside Messenger, Facebook and so on, which cannot add icons. */
export type InstallWay = 'installed' | 'inapp' | 'ios' | 'android' | 'none';

export function installWay(ua: string, standalone: boolean, touchPoints = 0): InstallWay {
  if (standalone) return 'installed';
  const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1);
  const android = /android/i.test(ua);
  if (!ios && !android) return 'none';
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly|BytedanceWebview|Twitter|Snapchat|; wv\)/i.test(ua)) return 'inapp';
  return ios ? 'ios' : 'android';
}

export const INSTALL_KEY = 'tagai-install';
export const SNOOZE_DAYS = 3;
/** What the player said: `done` is never asked again, a time is when they last said "Not now". */
export function shouldAsk(saved: string | null, now: number): boolean {
  if (saved === 'done') return false;
  const t = Number(saved);
  return !t || now - t > SNOOZE_DAYS * 86_400_000;
}

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  // Chrome fires this once, early, and only when the app is not installed yet. Keep it for our own button.
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallEvent; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { waiting = null; try { window.localStorage.setItem(INSTALL_KEY, 'done'); } catch { /* private mode */ } listeners.forEach((f) => f()); });
}
export const installEvent = (): InstallEvent | null => waiting;
export const onInstallChange = (f: () => void): (() => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
