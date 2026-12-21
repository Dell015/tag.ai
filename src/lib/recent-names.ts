/**
 * Names of friends added by name, newest first, so the host can add them again with one tap (D90).
 * Kept on this phone only, like guests themselves (see the privacy page).
 */
const KEY = 'tagai-recent-names';
export const MAX_RECENT_NAMES = 12;

const clean = (s: string) => s.trim().replace(/\s+/g, ' ').slice(0, 16);
const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export function recentNames(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && clean(x).length > 0).map(clean).slice(0, MAX_RECENT_NAMES) : [];
  } catch { return []; }
}

const save = (list: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode: no memory */ } };

/** Moves a name to the front (adds it if new) and returns the new list. */
export function rememberName(name: string): string[] {
  const n = clean(name);
  if (!n) return recentNames();
  const next = [n, ...recentNames().filter((x) => !same(x, n))].slice(0, MAX_RECENT_NAMES);
  save(next);
  return next;
}

export function forgetName(name: string): string[] {
  const next = recentNames().filter((x) => !same(x, name));
  save(next);
  return next;
}

/** Recent names not already in the room. */
export const namesToOffer = (recent: string[], inRoom: string[]): string[] => recent.filter((r) => !inRoom.some((n) => same(n, r)));
