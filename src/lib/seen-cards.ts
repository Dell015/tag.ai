/**
 * Cards turned over on this phone, oldest first. A game of 30 cards starts with ones the table has not had lately (D113).
 * Kept on this phone only. Card ids, nothing about players.
 */
const KEY = 'tagai-seen-cards';
const MAX_SEEN = 800;

export function seenCards(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function rememberSeen(id: string): void {
  try { localStorage.setItem(KEY, JSON.stringify([...seenCards().filter((x) => x !== id), id].slice(-MAX_SEEN))); } catch { /* private mode: no memory */ }
}

/** The cards to hold back when `count` of `ids` are dealt: the newest seen ones, always leaving enough for the game. */
export function holdBack(ids: string[], count: number, seen: string[]): string[] {
  const spare = ids.length - count;
  if (spare <= 0) return [];
  const here = new Set(ids);
  return seen.filter((id) => here.has(id)).slice(-spare);
}
