import { describe, expect, it } from 'vitest';
import { libraryCards } from '@/lib/data/card-pool';
import { picksPool } from '@/lib/data/game-pool';
import { JOINED_CARDS, ONLY_CARDS } from '@/lib/data/only-cards';
import { RETIRED_CARD_IDS } from '@/lib/data/retired-cards';
import { DECK_BY_ID, FREE_CARDS, PLAYABLE_DECKS, deckPool, freeCards, newCards, type DeckId } from '../decks';
import { cardLabel, kindOf, rollsPastTable, voteEnding } from '../card-kinds';
import { eligibleCards } from '../card-queue-builder';

const lib = libraryCards(true);
// The Monthly deck has no shipped cards: see monthly.test.ts.
const REAL = PLAYABLE_DECKS.filter((d) => d.id !== 'chaos' && d.id !== 'monthly');
const homes = (id: string) => REAL.filter((d) => d.has(lib.find((c) => c.id === id)!)).map((d) => d.id);
const play = (comfortFilters: string[]) => eligibleCards({ pool: deckPool(DECK_BY_ID.adult, lib), comfortFilters, trashedCardIds: [], playerCount: 6 });

describe('topics to skip reach the Adult deck', () => {
  it('Sex takes out every card tagged for it, and most of the deck', () => {
    const left = play(['Sexual Content']);
    expect(left.some((c) => c.topics.includes('sexual_content'))).toBe(false);
    expect(left.length).toBeLessThan(play([]).length / 2);
    expect(left.filter((c) => /\b(sex|bed|bedroom|slept|hooked up|hookup|nude)\b/i.test(`${c.text} ${c.tool?.labels?.join(' ') ?? ''}`)).map((c) => c.id)).toEqual([]);
  });
  it('Exes takes out every card about an ex', () => {
    const left = play(['Past Relationships']);
    expect(left.length).toBeLessThan(play([]).length);
    expect(left.filter((c) => /\b(ex|exes|breakup|broke up)\b/i.test(`${c.text} ${c.tool?.labels?.join(' ') ?? ''}`)).map((c) => c.id)).toEqual([]);
  });
});

describe('cards that name their deck', () => {
  it('belong to that deck and Shuffle everything, and nothing else', () => {
    for (const c of [...JOINED_CARDS, ...ONLY_CARDS]) {
      expect(homes(c.id), c.id).toEqual([c.only]);
      expect(DECK_BY_ID.chaos.has(c), c.id).toBe(true);
    }
  });
  it('the new ones are 30 for Deep, 30 for Spicy and 40 for Lovers, each with topics', () => {
    expect(ONLY_CARDS.filter((c) => c.only === 'deep')).toHaveLength(30);
    expect(ONLY_CARDS.filter((c) => c.only === 'spicy')).toHaveLength(30);
    expect(ONLY_CARDS.filter((c) => c.only === 'lovers')).toHaveLength(40);
    expect(ONLY_CARDS.every((c) => c.topics.length > 0)).toBe(true);
  });
  it('Shuffle everything shows them in their own deck colour', () => {
    const all = picksPool({ decks: ['chaos', ...REAL.map((d) => d.id)], sources: [] }, lib);
    ONLY_CARDS.forEach((c) => expect(all.find((x) => x.id === c.id)?.deckId).toBe(c.only));
  });
});

describe('what is in and out of play', () => {
  it('retired cards are never dealt', () => {
    expect(lib.filter((c) => RETIRED_CARD_IDS.has(c.id))).toEqual([]);
    expect(['card-003', 'card-122', 'play-064', 'adult-053', 'adult-096'].filter((id) => lib.some((c) => c.id === id))).toEqual([]);
  });
  it('the ten cards that came back are intensity 2 and in a deck', () => {
    for (const id of ['card-001', 'card-100', 'card-186', 'card-187', 'card-188', 'card-190', 'card-191', 'card-192', 'card-194', 'card-195']) {
      expect(lib.find((c) => c.id === id)?.intensity, id).toBe(2);
      expect(homes(id).length, id).toBeGreaterThan(0);
    }
  });
});

describe('free cards', () => {
  const sets = REAL.map((d) => ({ id: d.id, cards: freeCards(lib, d.id) }));
  it('30 in each deck, and no card is free in two', () => {
    sets.forEach((s) => expect(s.cards.length, s.id).toBe(FREE_CARDS));
    const ids = sets.flatMap((s) => s.cards.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('are spread over the card types a deck has', () => {
    const plain = (id: DeckId, kind: string) => freeCards(lib, id).filter((c) => kindOf(c) === kind && !c.everyone).length;
    expect(plain('spicy', 'truth')).toBeLessThanOrEqual(6);
    expect(plain('spicy', 'dare')).toBeGreaterThanOrEqual(2);
    expect(plain('barkada', 'dare')).toBeGreaterThanOrEqual(2);
    expect(plain('barkada', 'rule')).toBeLessThanOrEqual(5);
    sets.forEach((s) => expect(new Set(s.cards.map(kindOf)).size, s.id).toBeGreaterThanOrEqual(3));
  });
  it('the unlock sheet counts only cards the player could not play yet', () => {
    const n = newCards('barkada', lib, []);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(deckPool(DECK_BY_ID.barkada, lib).length - FREE_CARDS);
    expect(newCards('barkada', lib, ['deck-barkada'])).toBe(0);
    expect(newCards('barkada', lib, ['deck-spicy'])).toBeLessThan(n);
  });
});

describe('labels and endings', () => {
  it('whole-table cards say how the table answers', () => {
    const label = (id: string) => cardLabel(lib.find((c) => c.id === id)!);
    expect(label('topic-001')).toBe('Agree or disagree');
    expect(label('topic-077')).toBe('Would you rather');
    expect(label('topic-012')).toBe('Everyone answers');
    expect(label('play-043')).toBe('Vote');
  });
  it('the vote ends the right way for each', () => {
    const end = (id: string) => { const e = voteEnding(lib.find((c) => c.id === id)!); return `${e.word} ${e.line}`; };
    expect(end('play-084')).toBe('Vote! Thumbs up or down.');
    expect(end('topic-039')).toBe('Vote! Say your pick.');
    expect(end('play-043')).toBe('Point! Everyone points at once.');
  });
  it('a die never asks for more players than there are', () => {
    expect(rollsPastTable('Roll the die. That many players {drink}.', 5, 4)).toBe(true);
    expect(rollsPastTable('Roll the die. That many players {drink}.', 4, 4)).toBe(false);
    expect(rollsPastTable('Roll the die and count that many players clockwise.', 6, 4)).toBe(false);
    expect(rollsPastTable('Roll the die. Name that many provinces.', 6, 4)).toBe(false);
  });
});
