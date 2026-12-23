/**
 * Shop catalogue: coin packages, decks and looks. The old card packs joined the decks (D100, only-cards.ts).
 */
export type ShopKind = 'coins' | 'deck' | 'tool' | 'frame' | 'back' | 'theme';

export interface CoinPackage { id: string; name: string; price: number; coins: number; bonus?: number; badge?: string }
export interface ShopItem { id: string; kind: Exclude<ShopKind, 'coins'>; name: string; price: number; description: string; value?: string; /** Hidden in the Shop unless 18+ cards are on. */ adult?: boolean; /** Given, never sold: only shown to players who have it. */ gift?: boolean }

/** Beta prices. The database holds the same numbers (coin_packages, migration 015): change both together. */
export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'starter', name: 'Starter', price: 10, coins: 50 },
  { id: 'night-out', name: 'Night Out', price: 20, coins: 110 },
  { id: 'party-pack', name: 'Party Pack', price: 50, coins: 300 },
  { id: 'treasurer', name: 'Treasurer', price: 100, coins: 650 },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Decks (D95): unlock once, play every card for good. Before that, 30 free cards from each deck.
  // Prices match DECK_PRICE / ADULT_DECK_PRICE in decks.ts and the database (migration 042).
  { id: 'deck-life', kind: 'deck', name: 'Life', price: 50, description: 'Work, money, dreams and growing up.', value: 'life' },
  { id: 'deck-deep', kind: 'deck', name: 'Deep', price: 50, description: 'Honest, slow questions about what matters.', value: 'deep' },
  { id: 'deck-barkada', kind: 'deck', name: 'Barkada', price: 50, description: 'Banter, roasts and dares for the squad.', value: 'barkada' },
  { id: 'deck-lovers', kind: 'deck', name: 'Lovers', price: 50, description: 'Love, trust and what you never said.', value: 'lovers' },
  { id: 'deck-spicy', kind: 'deck', name: 'Spicy', price: 50, description: 'Bold from the first card.', value: 'spicy' },
  { id: 'deck-adult', kind: 'deck', name: 'Adult', price: 80, description: 'Flirty to frank, for adults only.', value: 'adult', adult: true },

  { id: 'frame-stripe', kind: 'frame', name: 'Stripe frame', price: 10, description: 'A striped ring around your avatar.', value: 'stripe' },
  { id: 'frame-dots', kind: 'frame', name: 'Dots frame', price: 10, description: 'A dotted ring around your avatar.', value: 'dots' },
  { id: 'frame-double', kind: 'frame', name: 'Double frame', price: 10, description: 'Two thin rings around your avatar.', value: 'double' },
  // Given to writers in the first three Monthly decks (D102, migration 050).
  { id: 'frame-early', kind: 'frame', name: 'Early contributor', price: 0, description: 'You wrote a card in an early Monthly deck.', value: 'early', gift: true },

  { id: 'back-jeepney', kind: 'back', name: 'Jeepney stripes', price: 15, description: 'Face-down cards in loud diagonal stripes.', value: 'jeepney' },
  { id: 'back-checker', kind: 'back', name: 'Checker', price: 15, description: 'Face-down cards in a checkerboard.', value: 'checker' },
  { id: 'back-sunburst', kind: 'back', name: 'Sunburst', price: 15, description: 'Face-down cards with rays from the centre.', value: 'sunburst' },
  { id: 'back-ink', kind: 'back', name: 'Plain ink', price: 15, description: 'Face-down cards in solid dark ink.', value: 'ink' },

  { id: 'theme-blue', kind: 'theme', name: 'Blue accent', price: 20, description: 'Buttons and highlights in blue outside games.', value: '66 116 255' },
  { id: 'theme-pink', kind: 'theme', name: 'Pink accent', price: 20, description: 'Buttons and highlights in pink outside games.', value: '255 130 178' },
  { id: 'theme-green', kind: 'theme', name: 'Green accent', price: 20, description: 'Buttons and highlights in green outside games.', value: '48 190 112' },
];

export const itemById = (id: string) => SHOP_ITEMS.find((i) => i.id === id);
