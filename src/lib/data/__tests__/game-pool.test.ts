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
});
