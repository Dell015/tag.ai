/**
 * The game a player left to buy coins. PayMongo's page sends them back to the Shop without it, so the phone keeps the
 * game code while they pay (D114). Used once, and forgotten after an hour.
 */
const KEY = 'tagai-pay-game';
const KEEP_MS = 60 * 60 * 1000;
const CODE = /^[A-Z0-9]{6}$/;

/** Call right before opening the payment page. No game means any older note is dropped. */
export function keepGameForReturn(game: string | null, now = Date.now()): void {
  try {
    if (game && CODE.test(game)) localStorage.setItem(KEY, JSON.stringify({ game, at: now }));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: no way back, the coins still arrive */ }
}

export function takeGameForReturn(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localStorage.removeItem(KEY);
    const v = JSON.parse(raw) as { game?: unknown; at?: unknown } | null;
    return typeof v?.game === 'string' && CODE.test(v.game) && typeof v.at === 'number' && now - v.at < KEEP_MS ? v.game : null;
  } catch { return null; }
}
