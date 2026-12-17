import type { GameSource, RoomConfig } from '@/lib/data/rooms';
import { sourceCards } from '@/lib/data/game-source';
import { DECK_BY_ID, deckPool, type DeckId } from '@/lib/game/decks';
import type { QueuedCard } from '@/lib/game/escalation-engine';

export interface Picks { decks: DeckId[]; sources: GameSource[] }

/** Every card the chosen decks and own cards hold. A card that sits in two of them is kept once. */
export function picksPool(picks: Picks, library: QueuedCard[]): QueuedCard[] {
  const seen = new Set<string>();
  const out: QueuedCard[] = [];
  const add = (c: QueuedCard) => { if (!seen.has(c.id)) { seen.add(c.id); out.push(c); } };
  if (picks.decks.includes('chaos')) {
    // Shuffle everything: a card shows one of the chosen decks that really holds it, picked from its id so the
    // colours mix (not all Icebreaker blue, not all Shuffle orange) and stay the same on every phone.
    const holders = new Map<string, DeckId[]>();
    for (const id of picks.decks) {
      const d = DECK_BY_ID[id];
      if (!d || id === 'chaos') continue;
      deckPool(d, library).forEach((c) => { const h = holders.get(c.id); if (h) h.push(id); else holders.set(c.id, [id]); });
    }
    const chaos = DECK_BY_ID.chaos;
    const cards = [...picks.decks.filter((id) => id !== 'chaos').flatMap((id) => (DECK_BY_ID[id] ? deckPool(DECK_BY_ID[id], library) : [])), ...(chaos ? deckPool(chaos, library) : [])];
    for (const c of cards) {
      if (c.deckId) { add(c); continue; }
      const h = holders.get(c.id);
      add({ ...c, deckId: h ? h[hash(c.id) % h.length] : 'chaos' });
    }
  } else {
    // Each card remembers the first chosen deck it came from, so the card shows that deck's name and colour.
    for (const id of picks.decks) { const d = DECK_BY_ID[id]; if (d) deckPool(d, library).forEach((c) => add(c.deckId ? c : { ...c, deckId: id })); }
  }
  for (const s of picks.sources) sourceCards(s).forEach(add);
  return out;
}

/** Small stable string hash, the same on every phone. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** True when any chosen deck can draw 18+ cards, so the table must confirm everyone is an adult. */
export const picksHaveAdult = (picks: Picks, pool: QueuedCard[]): boolean =>
  picks.decks.some((id) => DECK_BY_ID[id]?.adult || DECK_BY_ID[id]?.includesAdult) || pool.some((c) => c.adult);

export const picksLabel = (picks: Picks): string =>
  [...picks.decks.map((id) => DECK_BY_ID[id]?.name ?? id), ...picks.sources.map((s) => s.name)].join(' + ');

export const roomPicks = (cfg: RoomConfig): Picks | undefined => cfg.picks;
