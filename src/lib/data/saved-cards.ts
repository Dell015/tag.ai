import type { QueuedCard } from '@/lib/game/escalation-engine';

/**
 * Live cards that did not ship with this version of the app: the Monthly deck and approved player cards (D102).
 * They are kept on the phone, so the same decks are there with no internet.
 */
const KEY = 'tagai-extra-cards';
const NONE: QueuedCard[] = [];
let known: QueuedCard[] | undefined;

const usable = (c: unknown): c is QueuedCard => {
  const x = c as Partial<QueuedCard> | null;
  return !!x && typeof x.id === 'string' && typeof x.text === 'string' && typeof x.cardType === 'string' && typeof x.intensity === 'number' && Array.isArray(x.topics);
};

/** The same array until something new is saved, so work done per library is not repeated. */
export function savedCards(): QueuedCard[] {
  if (known) return known;
  if (typeof window === 'undefined') return NONE;
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    known = Array.isArray(v) ? v.filter(usable) : NONE;
  } catch { known = NONE; }
  return known;
}

export function saveCards(cards: QueuedCard[]): void {
  known = cards;
  try { window.localStorage.setItem(KEY, JSON.stringify(cards)); } catch { /* full or blocked: they stay for this visit */ }
}
