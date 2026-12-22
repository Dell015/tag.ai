import { describe, expect, it } from 'vitest';
import { picksPool } from '@/lib/data/game-pool';
import { buildLibrary } from '@/lib/data/start-game';

describe('picksPool', () => {
  it('keeps a card once when two decks hold it', () => {
    const lib = buildLibrary();
    const both = picksPool({ decks: ['barkada', 'spicy', 'chaos'], sources: [] }, lib);
    expect(new Set(both.map((c) => c.id)).size).toBe(both.length);
    expect(both.length).toBeGreaterThan(picksPool({ decks: ['barkada'], sources: [] }, lib).length);
  });

  it('Shuffle everything keeps each card in its real deck colour', () => {
    const lib = buildLibrary();
    const all = ['chaos', 'icebreaker', 'family', 'life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'] as const;
    const pool = picksPool({ decks: [...all], sources: [] }, lib);
    const counts: Record<string, number> = {};
    pool.forEach((c) => { counts[c.deckId ?? 'none'] = (counts[c.deckId ?? 'none'] ?? 0) + 1; });
    // Before the fix every card was tagged chaos (orange) because chaos came first in the list.
    expect(Object.keys(counts).filter((k) => k !== 'chaos').length).toBeGreaterThanOrEqual(6);
    expect((counts.chaos ?? 0) / pool.length).toBeLessThan(0.1);
  });

  it('retired decks (Icebreaker, Family) are skipped and never shown on a card', () => {
    const lib = buildLibrary();
    expect(picksPool({ decks: ['icebreaker', 'family'], sources: [] }, lib)).toHaveLength(0);
    const all = picksPool({ decks: ['chaos', 'life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'], sources: [] }, lib);
    expect(all.some((c) => c.deckId === 'icebreaker' || c.deckId === 'family' || c.deckId === 'chaos')).toBe(false);
    // Cards only those two decks held (the mildest ones) stay out of Shuffle everything too.
    const ice = picksPool({ decks: ['life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'], sources: [] }, lib);
    expect(all.length).toBe(ice.length);
  });

  it('a deck you have not unlocked gives the same 30 free cards; unlocking gives all of it (D95)', () => {
    const lib = buildLibrary();
    const free = picksPool({ decks: ['barkada'], sources: [] }, lib, []);
    const again = picksPool({ decks: ['barkada'], sources: [] }, lib, []);
    const full = picksPool({ decks: ['barkada'], sources: [] }, lib, ['deck-barkada']);
    expect(free).toHaveLength(30);
    expect(again.map((c) => c.id)).toEqual(free.map((c) => c.id));
    expect(full.length).toBeGreaterThan(100);
    // Shuffle everything mixes only what you can play: owned decks in full, 30 from each of the rest.
    const all = ['chaos', 'life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'] as const;
    const mixFree = picksPool({ decks: [...all], sources: [] }, lib, []);
    expect(mixFree.length).toBeLessThanOrEqual(6 * 30);
    const mixOne = picksPool({ decks: [...all], sources: [] }, lib, ['deck-barkada']);
    expect(mixOne.length).toBeGreaterThan(mixFree.length);
  });

  it('two locked decks that share cards still give mostly different free cards (D98)', () => {
    const two = picksPool({ decks: ['barkada', 'spicy'], sources: [] }, buildLibrary(), []);
    expect(two.length).toBeGreaterThanOrEqual(48);
  });
});
