/**
 * The deck catalogue. A deck is a kind of conversation with a price per card.
 * Players buy a number of cards from each deck before the game (the basket).
 * Pools are worked out from the card data, so new cards flow into decks by themselves.
 */
import type { GameMode } from '@/types/game';
import type { QueuedCard } from '@/lib/game/escalation-engine';

export type DeckId = 'icebreaker' | 'family' | 'life' | 'deep' | 'barkada' | 'lovers' | 'spicy' | 'adult' | 'chaos';

export interface DeckDef {
  id: DeckId;
  name: string;
  blurb: string;
  /** Coins one card uses from the pot. Every stack costs 1 coin a card, Wild cards are always free. */
  price: number;
  /** Base game mode: sets how likely each heat level is, entry heat and wild card gap. Its colour is the deck colour. */
  mode: GameMode;
  /** Which cards belong to the deck. */
  has: (c: QueuedCard) => boolean;
  /** False while the deck has no cards yet. It is shown as coming soon and cannot be bought. */
  ready: boolean;
  /** Needs every player to confirm they are 18 or older. */
  adult?: boolean;
  /** Can draw adult cards, so it needs the same confirmation. */
  includesAdult?: boolean;
  /** No longer offered (D88: Icebreaker and Family made the start too slow). Kept so old posts, suggestions and
   *  saved rooms still show the deck's name; it is hidden from setup, the Decks tab and the suggest form. */
  retired?: boolean;
}

const real = (c: QueuedCard) => c.cardType !== 'wild' && !c.adult;
const inCats = (c: QueuedCard, cats: string[]) => cats.includes(c.category);
const RISKY = ['sexual_content', 'past_relationships', 'death', 'trauma', 'mental_health', 'politics', 'religion'];

export const DECKS: DeckDef[] = [
  { id: 'icebreaker', name: 'Icebreaker', blurb: 'Light questions for people who just met', price: 1, mode: 'icebreaker', ready: true, retired: true,
    has: (c) => real(c) && ((c.intensity <= 3 && inCats(c, ['hot_takes', 'hypotheticals', 'memories', 'dares'])) || c.intensity === 1) },
  { id: 'family', name: 'Family', blurb: 'Clean and safe for all ages', price: 1, mode: 'family', ready: true, retired: true,
    has: (c) => real(c) && c.intensity <= 2 && !c.topics.some((t) => RISKY.includes(t)) && !inCats(c, ['roasts', 'confessions', 'relationships']) },
  { id: 'life', name: 'Life', blurb: 'Work, money, dreams and growing up', price: 1, mode: 'icebreaker', ready: true,
    has: (c) => real(c) && c.intensity <= 4 && inCats(c, ['memories', 'hypotheticals', 'deep_philosophical']) },
  { id: 'deep', name: 'Deep', blurb: 'Honest, slow questions about what matters', price: 1, mode: 'lovers', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['deep_philosophical', 'confessions', 'memories']) },
  { id: 'barkada', name: 'Barkada', blurb: 'Banter, roasts and dares for the squad', price: 1, mode: 'barkada', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['roasts', 'hot_takes', 'dares', 'controversial', 'confessions']) },
  { id: 'lovers', name: 'Lovers', blurb: 'Love, trust and what you never said', price: 1, mode: 'lovers', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['relationships', 'confessions', 'memories']) },
  { id: 'spicy', name: 'Spicy', blurb: 'High heat from the first card', price: 1, mode: 'spicy', ready: true,
    has: (c) => real(c) && c.intensity >= 3 },
  { id: 'adult', name: 'Adult', blurb: 'Flirty to frank, for adults only', price: 1, mode: 'spicy', ready: true, adult: true,
    has: (c) => c.cardType !== 'wild' && !!c.adult },
  { id: 'chaos', name: 'Shuffle everything', blurb: 'Every card from every deck in one pile, 18+ cards included', price: 1, mode: 'chaos', ready: true, includesAdult: true,
    // Every card some offered deck holds. Cards only the retired decks held (the mildest ones) stay out.
    has: (c) => c.cardType !== 'wild' && DECKS.some((d) => !d.retired && d.id !== 'chaos' && d.has(c)) },
];

/** Decks players can pick: ready and not retired. */
export const PLAYABLE_DECKS: DeckDef[] = DECKS.filter((d) => d.ready && !d.retired);
export const isPlayable = (id: string): boolean => PLAYABLE_DECKS.some((d) => d.id === id);

export const DECK_GROUPS: { label: string; hint: string; ids: DeckId[] }[] = [
  { label: 'Real life', hint: 'Things people actually go through', ids: ['life', 'deep'] },
  { label: 'Your crowd', hint: 'Made for who is at the table', ids: ['barkada', 'lovers'] },
  { label: 'Turn it up', hint: 'More heat, more stories', ids: ['spicy', 'adult'] },
  { label: 'Or shuffle it all', hint: 'No rules about what comes next', ids: ['chaos'] },
];

export const DECK_BY_ID: Record<DeckId, DeckDef> = Object.fromEntries(DECKS.map((d) => [d.id, d])) as Record<DeckId, DeckDef>;
export const deckOf = (id: string): DeckDef | undefined => DECK_BY_ID[id as DeckId];

/** A session is a deck played for a set number of cards: Short or Long. */
export const SESSIONS = { short: 10, long: 30 } as const;
export type SessionLength = keyof typeof SESSIONS;
/** Cards offered when the table runs out and wants to keep going (10 coins). */
export const MORE_CARDS = 10;

export type Basket = Partial<Record<DeckId, number>>;

/** Cards available to a deck from a library. */
export function deckPool(deck: DeckDef, library: QueuedCard[]): QueuedCard[] {
  return library.filter(deck.has);
}

// ─── Owning decks (D95) ─────────────────────────────────────────────────────
/** Cards anyone can play from a deck they have not unlocked. The same cards for everyone. */
export const FREE_CARDS = 30;
/** Coins to unlock a deck for good. The database holds the same prices (shop_items, migration 042). */
export const DECK_PRICE = 50;
export const ADULT_DECK_PRICE = 80;
/** The shop item that unlocks a deck. */
export const deckItemId = (id: DeckId): string => `deck-${id}`;
export const deckPrice = (id: DeckId): number => (DECK_BY_ID[id]?.adult ? ADULT_DECK_PRICE : DECK_PRICE);
/** Shuffle everything is never bought: it mixes what you own. */
export const ownsDeck = (owned: readonly string[], id: DeckId): boolean => id === 'chaos' || owned.includes(deckItemId(id));

const rank = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/**
 * The free starter cards of a deck: picked by deck and card id, so every phone and every game gets the same ones,
 * and decks that share cards do not give away the same 30 (D98).
 */
export function freeCards(cards: QueuedCard[], deckId: DeckId): QueuedCard[] {
  return [...cards].sort((a, b) => rank(`${deckId}:${a.id}`) - rank(`${deckId}:${b.id}`)).slice(0, FREE_CARDS);
}

/** What a player can draw from one deck: all of it once unlocked, otherwise its free starter cards. */
export function playPool(deck: DeckDef, library: QueuedCard[], owned: readonly string[]): QueuedCard[] {
  const all = deckPool(deck, library);
  return ownsDeck(owned, deck.id) ? all : freeCards(all, deck.id);
}

/** Adds baskets together (the shared basket plus each player's own). */
export function sumBaskets(...baskets: (Basket | undefined)[]): Basket {
  const out: Basket = {};
  for (const b of baskets) for (const [k, v] of Object.entries(b ?? {})) out[k as DeckId] = (out[k as DeckId] ?? 0) + Math.max(0, v ?? 0);
  return out;
}

export const basketCards = (b: Basket): number => Object.values(b).reduce((a, n) => a + Math.max(0, n ?? 0), 0);

/** Coins a basket costs. */
export function basketCost(b: Basket): number {
  const total = Object.entries(b).reduce((a, [id, n]) => a + (deckOf(id)?.price ?? 0) * Math.max(0, n ?? 0), 0);
  return Math.round(total * 1000) / 1000;
}

/** Decks with at least one card, biggest first, for the name on the recap. */
export function basketNames(b: Basket): string {
  return Object.entries(b).filter(([, n]) => (n ?? 0) > 0).sort((a, c) => (c[1] ?? 0) - (a[1] ?? 0)).map(([id]) => deckOf(id)?.name ?? id).join(' + ');
}

/** True when the basket can draw adult cards (the Adult deck or Chaos), so the table must confirm 18+. */
export const basketHasAdult = (b: Basket): boolean => Object.entries(b).some(([id, n]) => (n ?? 0) > 0 && (deckOf(id)?.adult || deckOf(id)?.includesAdult));
