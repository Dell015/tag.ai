/**
 * Crash log in our own database (migration 047), read in Admin, Errors. No outside service.
 * What is sent: the error text, the screen, the place in the code, the release and the kind of phone.
 * What is never sent: names, emails, card text, game codes, or who the player is.
 */
import { getBrowserClient } from '@/lib/supabase/browser';
import { BUILD } from '@/lib/build';

/** Lost connections, closed tabs and browser extensions are not faults in TagAi. */
const IGNORE = /failed to fetch|load failed|networkerror|network request failed|aborted|aborterror|resizeobserver loop|^script error\.?$|chrome-extension|moz-extension|safari-web-extension|java object is gone|__gCrWeb|webkit\.messageHandlers/i;

/** "/game/AB12CD/play" becomes "/game/*\/play": the screen matters, the code does not. */
export function screenOf(path: string): string {
  return path.split(/[?#]/)[0].replace(/^\/(game|r)\/[^/]+/, '/$1/*').replace(/^\/stacks\/in-game\/[^/]+/, '/stacks/in-game/*').replace(/^\/stacks\/(?!liked$|in-game\/)[^/]+/, '/stacks/*').slice(0, 80);
}

export function cleanMessage(m: string): string {
  return m.replace(/[^\s@"']+@[^\s@"']+/g, '(email)').replace(/"[^"]{40,}"/g, '"(text)"').replace(/\d{5,}/g, '(number)').replace(/\s+/g, ' ').trim().slice(0, 300);
}

/** The first lines of a stack with file names only, no address. */
export function spotOf(stack: string | undefined): string {
  if (!stack) return '';
  return Array.from(stack.matchAll(/([\w.~-]+\.js)(?:\?[^:\s)]*)?:(\d+):(\d+)/g)).slice(0, 4).map((m) => `${m[1]}:${m[2]}:${m[3]}`).join(' < ').slice(0, 300);
}

export function deviceOf(ua: string): string {
  const os = /iphone|ipad|ipod/i.test(ua) ? `iPhone ${/OS (\d+)/.exec(ua)?.[1] ?? ''}` : /android/i.test(ua) ? `Android ${/Android (\d+)/i.exec(ua)?.[1] ?? ''}` : 'Computer';
  const app = /FBAN|FBAV|Messenger|Instagram/i.test(ua) ? 'inside another app' : /edg/i.test(ua) ? 'Edge' : /crios|chrome/i.test(ua) ? 'Chrome' : /fxios|firefox/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'other';
  return `${os.trim()}, ${app}`;
}

const sent = new Set<string>();
const MAX_PER_VISIT = 5;

/** Sends one crash. The same one is only sent once per visit, and it never throws. */
export function logError(error: unknown): void {
  try {
    if (process.env.NODE_ENV !== 'production') return;
    const e = error instanceof Error ? error : new Error(typeof error === 'string' ? error : 'Unknown error');
    const message = cleanMessage(`${e.name}: ${e.message}`);
    if (IGNORE.test(message) || IGNORE.test(e.stack ?? '') || sent.has(message) || sent.size >= MAX_PER_VISIT) return;
    sent.add(message);
    const sb = getBrowserClient();
    if (!sb) return;
    void sb.rpc('log_error' as never, { p_message: message, p_place: screenOf(window.location.pathname), p_spot: spotOf(e.stack), p_build: BUILD, p_device: deviceOf(navigator.userAgent) } as never).then(() => undefined, () => undefined);
  } catch { /* the log must never cause a second crash */ }
}
