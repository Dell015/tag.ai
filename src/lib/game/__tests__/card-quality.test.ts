import { describe, expect, it } from 'vitest';
import { libraryCards } from '@/lib/data/card-pool';
import { DECKS } from '../decks';

/**
 * Checks that every new card, from any file, has to pass. The reasons are in docs/CARD_GUIDE.md section 13.
 */
const cards = libraryCards(true).filter((c) => c.cardType !== 'wild');
const words = (t: string) => new Set(t.toLowerCase().replace(/\{[a-z]+\}/g, '').replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2));
const similarity = (a: Set<string>, b: Set<string>) => {
  let both = 0;
  a.forEach((w) => b.has(w) && both++);
  return both / (a.size + b.size - both || 1);
};

describe('card quality', () => {
  it('ids are unique', () => {
    const ids = cards.map((c) => c.id);
    expect(ids.length - new Set(ids).size).toBe(0);
  });
  it('no card is longer than 150 characters (it has to be read aloud, drunk)', () => {
    expect(cards.filter((c) => c.text.length > 150).map((c) => c.id)).toEqual([]);
  });
  it('every card belongs to at least one deck besides Shuffle everything', () => {
    const homeless = cards.filter((c) => !DECKS.some((d) => d.id !== 'chaos' && d.has(c)));
    expect(homeless.map((c) => c.id)).toEqual([]);
  });
  it('no two cards are near copies of each other', () => {
    const w = cards.map((c) => words(c.text));
    const pairs: string[] = [];
    for (let i = 0; i < cards.length; i++) {
      for (let j = i + 1; j < cards.length; j++) {
        if (similarity(w[i], w[j]) >= 0.8) pairs.push(`${cards[i].id} / ${cards[j].id}`);
      }
    }
    expect(pairs).toEqual([]);
  });
  it('a card with no heat of its own never sits above 5 or below 1', () => {
    expect(cards.filter((c) => c.intensity < 1 || c.intensity > 5).map((c) => c.id)).toEqual([]);
  });
});
