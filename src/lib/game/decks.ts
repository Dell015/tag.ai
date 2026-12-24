/**
 * The deck catalogue. A deck is a kind of conversation with a price per card.
 * Players buy a number of cards from each deck before the game (the basket).
 * Pools are worked out from the card data, so new cards flow into decks by themselves.
 */
import type { GameMode } from '@/types/game';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import { kindOf } from '@/lib/game/card-kinds';

export type DeckId = 'icebreaker' | 'family' | 'life' | 'deep' | 'barkada' | 'lovers' | 'spicy' | 'adult' | 'monthly' | 'chaos';

export interface DeckDef {
  id: DeckId;
  name: string;
  blurb: string;
  /** The blurb in 18 characters or less, for the narrow strips on Pick decks. */
  mood?: string;
  /** Coins one card uses from the pot. Every stack costs 1 coin a card, Wild cards are always free. */
  price: number;
  /** Base game mode: sets how likely each intensity is, entry heat and wild card gap. Its colour is the deck colour. */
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

/** Deck rules for cards that do not name their own deck. */
const RULES: DeckDef[] = [
  { id: 'icebreaker', name: 'Icebreaker', blurb: 'Light questions for people who just met', price: 1, mode: 'icebreaker', ready: true, retired: true,
    has: (c) => real(c) && ((c.intensity <= 3 && inCats(c, ['hot_takes', 'hypotheticals', 'memories', 'dares'])) || c.intensity === 1) },
  { id: 'family', name: 'Family', blurb: 'Clean and safe for all ages', price: 1, mode: 'family', ready: true, retired: true,
    has: (c) => real(c) && c.intensity <= 2 && !c.topics.some((t) => RISKY.includes(t)) && !inCats(c, ['roasts', 'confessions', 'relationships']) },
  { id: 'life', name: 'Life', blurb: 'Work, money, dreams and growing up', mood: 'Work and dreams', price: 1, mode: 'icebreaker', ready: true,
    has: (c) => real(c) && c.intensity <= 4 && inCats(c, ['memories', 'hypotheticals', 'deep_philosophical']) },
  { id: 'deep', name: 'Deep', blurb: 'Honest, slow questions about what matters', mood: 'Honest talks', price: 1, mode: 'lovers', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['deep_philosophical', 'confessions', 'memories']) },
  { id: 'barkada', name: 'Barkada', blurb: 'Banter, roasts and dares for the squad', mood: 'Roasts and dares', price: 1, mode: 'barkada', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['roasts', 'hot_takes', 'dares', 'controversial', 'confessions']) },
  { id: 'lovers', name: 'Lovers', blurb: 'Love, trust and what you never said', mood: 'Love and trust', price: 1, mode: 'lovers', ready: true,
    has: (c) => real(c) && c.intensity >= 2 && inCats(c, ['relationships', 'confessions', 'memories']) },
  { id: 'spicy', name: 'Spicy', blurb: 'Bold from the first card', mood: 'Bold questions', price: 1, mode: 'spicy', ready: true,
    has: (c) => real(c) && c.intensity >= 3 },
  { id: 'adult', name: 'Adult', blurb: 'Flirty to frank, for adults only', mood: 'Flirty to frank', price: 1, mode: 'spicy', ready: true, adult: true,
    has: (c) => c.cardType !== 'wild' && !!c.adult },
  // The most cheered player cards of a month (D102). Only cards marked for it, and hidden while there are none.
  { id: 'monthly', name: 'Monthly', blurb: 'Written by players, new every month', mood: 'Made by players', price: 1, mode: 'barkada', ready: true,
    has: () => false },
  { id: 'chaos', name: 'Shuffle everything', blurb: 'Every deck in one pile, 18+ included', mood: 'All decks in one', price: 1, mode: 'chaos', ready: true, includesAdult: true,
    // Every card some offered deck holds. Cards only the retired decks held (the mildest ones) stay out.
    has: (c) => c.cardType !== 'wild' && DECKS.some((d) => !d.retired && d.id !== 'chaos' && d.has(c)) },
];

/** The decks. A card marked `only` belongs to that one deck and skips the rules above (D100). */
export const DECKS: DeckDef[] = RULES.map((d) => (d.id === 'chaos' ? d : {
  ...d,
  has: (c: QueuedCard) => (c.only ? c.cardType !== 'wild' && c.only === d.id && !!c.adult === !!d.adult : d.has(c)),
}));

/** Decks players can pick: ready and not retired. */
export const PLAYABLE_DECKS: DeckDef[] = DECKS.filter((d) => d.ready && !d.retired);
/** The decks to show for these cards: the Monthly deck only once it has cards. */
export const decksFor = (library: QueuedCard[]): DeckDef[] => PLAYABLE_DECKS.filter((d) => d.id !== 'monthly' || library.some(d.has));
export const isPlayable = (id: string): boolean => PLAYABLE_DECKS.some((d) => d.id === id);

export const DECK_BY_ID: Record<DeckId, DeckDef> = Object.fromEntries(DECKS.map((d) => [d.id, d])) as Record<DeckId, DeckDef>;
export const deckOf = (id: string): DeckDef | undefined => DECK_BY_ID[id as DeckId];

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
/** Shuffle everything is never bought: it mixes what you own. The Monthly deck is free for everyone. */
export const ownsDeck = (owned: readonly string[], id: DeckId): boolean => id === 'chaos' || id === 'monthly' || owned.includes(deckItemId(id));

const rank = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/** What a card feels like at the table. Free cards are spread over these, so a starter set is not 29 truths and a dare. */
const flavour = (c: QueuedCard): string => `${c.everyone ? 'everyone-' : ''}${kindOf(c)}`;

const freeSets = new WeakMap<QueuedCard[], Map<DeckId, QueuedCard[]>>();

/**
 * The free starter cards of every deck, worked out together (D100). The decks take turns: each one adds a card of the
 * type it has least of so far, and a card one deck took is gone for the others. So every deck's 30 are spread over its
 * card types and no card is free in two decks. It only depends on the cards, so every phone gets the same sets.
 */
function freeSetsOf(library: QueuedCard[]): Map<DeckId, QueuedCard[]> {
  const known = freeSets.get(library);
  if (known) return known;
  const decks = RULES.filter((d) => d.ready && !d.retired && d.id !== 'chaos' && d.id !== 'monthly').map((d) => {
    const piles = new Map<string, QueuedCard[]>();
    deckPool(DECK_BY_ID[d.id], library).forEach((c) => { const k = flavour(c); const p = piles.get(k); if (p) p.push(c); else piles.set(k, [c]); });
    piles.forEach((p) => p.sort((a, b) => rank(`${d.id}:${a.id}`) - rank(`${d.id}:${b.id}`)));
    return { id: d.id, piles: Array.from(piles.entries()).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, cards]) => ({ cards, at: 0, taken: 0 })), out: [] as QueuedCard[] };
  });
  const gone = new Set<string>();
  let moved = true;
  while (moved) {
    moved = false;
    for (const d of decks) {
      if (d.out.length >= FREE_CARDS) continue;
      d.piles.forEach((p) => { while (p.at < p.cards.length && gone.has(p.cards[p.at].id)) p.at += 1; });
      const pile = d.piles.filter((p) => p.at < p.cards.length).sort((a, b) => a.taken - b.taken)[0];
      if (!pile) continue;
      const card = pile.cards[pile.at];
      gone.add(card.id); pile.at += 1; pile.taken += 1; d.out.push(card); moved = true;
    }
  }
  const sets = new Map(decks.map((d) => [d.id, d.out]));
  freeSets.set(library, sets);
  return sets;
}

/** The free starter cards of one deck. `library` is every card the player could have, not just this deck's. */
export const freeCards = (library: QueuedCard[], deckId: DeckId): QueuedCard[] => freeSetsOf(library).get(deckId) ?? [];

/** What a player can draw from one deck: all of it once unlocked, otherwise its free starter cards. */
export function playPool(deck: DeckDef, library: QueuedCard[], owned: readonly string[]): QueuedCard[] {
  return ownsDeck(owned, deck.id) ? deckPool(deck, library) : freeCards(library, deck.id);
}

/** Cards in a deck the player could not play before unlocking it: not in a deck they own and not free anywhere (D100). */
export function newCards(deckId: DeckId, library: QueuedCard[], owned: readonly string[]): number {
  const have = new Set(PLAYABLE_DECKS.filter((d) => d.id !== 'chaos').flatMap((d) => playPool(d, library, owned)).map((c) => c.id));
  return deckPool(DECK_BY_ID[deckId], library).filter((c) => !have.has(c.id)).length;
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
