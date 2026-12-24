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

/** Google refuses to sign anyone in from the browser inside Messenger, Instagram and so on (error 403, disallowed_useragent). */
export const googleWorksHere = (ua: string): boolean => installWay(ua, false) !== 'inapp';

/**
 * Where "Add to Home Screen" starts on an iPhone. Apple moves it almost every year, and one wrong step is a dead end:
 * `menu` iOS 27, behind the page menu on the left of the address bar. `dots` iOS 26, behind the three dots on the right.
 * `share` iOS 18 and older, Share in the bottom bar. `chrome` Chrome on iPhone. `ipad` Share at the top. `other` the rest.
 * The number is Safari's own "Version/27.0": the "iPhone OS" part has said 18 since iOS 26.
 */
export type IosStart = 'menu' | 'dots' | 'share' | 'chrome' | 'ipad' | 'other';
export function iosStart(ua: string, touchPoints = 0): IosStart {
  if (/CriOS\//.test(ua)) return 'chrome';
  if (/EdgiOS|FxiOS|OPT\/|OPiOS|DuckDuckGo|GSA\/|YaBrowser/i.test(ua)) return 'other';
  if (/ipad/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1)) return 'ipad';
  const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  if (!version) return 'other';
  return version >= 27 ? 'menu' : version === 26 ? 'dots' : 'share';
}

export const INSTALL_KEY = 'tagai-install';
export const SNOOZE_DAYS = 3;
/** What the player said: `done` is never asked again, a time is when they last said "Not now". */
export function shouldAsk(saved: string | null, now: number): boolean {
  if (saved === 'done') return false;
  const t = Number(saved);
  return !t || now - t > SNOOZE_DAYS * 86_400_000;
}

let gameOver = false;
/** Go home on the end screen. The question then waits for Home, so it never covers the end screen (D108). */
export const askAfterGame = (): void => { gameOver = true; };
export const isAfterGame = (): boolean => gameOver;
export const askedAfterGame = (): void => { gameOver = false; };

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  // Chrome fires this once, early, and only when the app is not installed yet. Keep it for our own button.
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); waiting = e as InstallEvent; listeners.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { waiting = null; try { window.localStorage.setItem(INSTALL_KEY, 'done'); } catch { /* private mode */ } listeners.forEach((f) => f()); });
}
export const installEvent = (): InstallEvent | null => waiting;
/** Opens the phone's own "Install app?" window (Android). Must be called from a tap. False when the browser has none ready. */
export async function installNow(): Promise<boolean> {
  const e = waiting;
  if (!e) return false;
  waiting = null; // a browser lets the page use it once, and sends a new one later
  listeners.forEach((f) => f());
  await e.prompt();
  const { outcome } = await e.userChoice;
  try { window.localStorage.setItem(INSTALL_KEY, outcome === 'accepted' ? 'done' : String(Date.now())); } catch { /* private mode */ }
  return true;
}
export const onInstallChange = (f: () => void): (() => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
