import { afterEach, describe, expect, it, vi } from 'vitest';
import { libraryCards, notBundled } from '@/lib/data/card-pool';
import { picksPool } from '@/lib/data/game-pool';
import { setRemoteContent } from '@/lib/data/remote-content';
import { RETIRED_CARD_IDS } from '@/lib/data/retired-cards';
import { savedCards, saveCards } from '@/lib/data/saved-cards';
import { SHOP_ITEMS } from '@/lib/data/shop-catalogue';
import { DECK_BY_ID, deckPool, decksFor, freeCards, newCards, ownsDeck, playPool } from '@/lib/game/decks';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import { monthChoices } from '@/components/admin/Monthly';

const bundled = libraryCards(true);
const written: QueuedCard[] = Array.from({ length: 12 }, (_, i) => ({ id: `month-2026-12-${i + 10}`, text: `Written by a player number ${i}`, cardType: 'question', kind: 'truth', intensity: 3, category: 'confessions', topics: [], only: 'monthly', by: 'Ana' }));
const lib = [...bundled, ...written];

afterEach(() => { saveCards([]); setRemoteContent(null); });

describe('the Monthly deck', () => {
  it('shows only while it has cards', () => {
    expect(decksFor(bundled).some((d) => d.id === 'monthly')).toBe(false);
    expect(decksFor(lib).map((d) => d.id)).toEqual(['life', 'deep', 'barkada', 'lovers', 'spicy', 'adult', 'monthly', 'chaos']);
  });
  it('is free for everyone, all of it', () => {
    expect(ownsDeck([], 'monthly')).toBe(true);
    expect(playPool(DECK_BY_ID.monthly, lib, [])).toHaveLength(12);
    expect(newCards('monthly', lib, [])).toBe(0);
  });
  it('keeps its cards out of the other decks and does not move their free cards', () => {
    for (const id of ['life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'] as const) {
      expect(deckPool(DECK_BY_ID[id], lib).some((c) => c.only === 'monthly'), id).toBe(false);
      expect(freeCards(lib, id).map((c) => c.id), id).toEqual(freeCards(bundled, id).map((c) => c.id));
    }
  });
  it('is dealt by itself and by Shuffle everything, in its own colour', () => {
    expect(picksPool({ decks: ['monthly'], sources: [] }, lib, []).map((c) => c.deckId)).toEqual(Array(12).fill('monthly'));
    const all = picksPool({ decks: ['chaos', 'life', 'monthly'], sources: [] }, lib, []);
    expect(all.filter((c) => c.deckId === 'monthly')).toHaveLength(12);
  });
  it('last month, now in its own deck, plays like any other card there', () => {
    const home = { ...written[0], only: 'lovers' as const };
    expect(deckPool(DECK_BY_ID.lovers, [...bundled, home]).some((c) => c.id === home.id)).toBe(true);
    expect(decksFor([...bundled, home]).some((d) => d.id === 'monthly')).toBe(false);
  });
});

describe('cards saved on the phone', () => {
  it('keeps what the app does not ship, and adds it to the offline library', () => {
    expect(notBundled(lib)).toEqual(written);
    saveCards(written);
    expect(libraryCards(true)).toHaveLength(bundled.length + 12);
    expect(libraryCards(true)).toBe(libraryCards(true));
  });
  it('never brings a retired card back', () => {
    expect(notBundled([{ ...written[0], id: Array.from(RETIRED_CARD_IDS)[0] }])).toEqual([]);
  });
  it('reads the copy from storage and drops rows that are not cards', async () => {
    vi.resetModules();
    const store = new Map([['tagai-extra-cards', JSON.stringify([written[0], { id: 1 }, null, 'x'])]]);
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) } });
    const fresh = await import('@/lib/data/saved-cards');
    expect(fresh.savedCards()).toEqual([written[0]]);
    vi.unstubAllGlobals();
    expect(savedCards()).toEqual([]);
  });
});

describe('around it', () => {
  it('the early frame is a gift, not something to buy', () => {
    expect(SHOP_ITEMS.filter((i) => i.gift).map((i) => i.id)).toEqual(['frame-early']);
  });
  it('offers last month first, by Manila time', () => {
    expect(monthChoices(new Date('2026-12-31T17:00:00Z')).map((m) => m.id)).toEqual(['2026-12-01', '2027-01-01', '2026-11-01', '2026-10-01']);
  });
});
