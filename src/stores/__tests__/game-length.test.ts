import { beforeEach, describe, expect, it } from 'vitest';
import { moreCards, useGameStore } from '@/stores/game-store';
import { focusUpcoming } from '@/lib/game/mid-game';
import { holdBack } from '@/lib/seen-cards';
import { gameCards } from '@/lib/data/start-game';

const card = (i: number, intensity = 2) => ({ id: `c${i}`, text: `Card ${i}`, cardType: 'question' as const, intensity, category: 'hot_takes' as const, topics: [] });
const cards = (from: number, n: number) => Array.from({ length: n }, (_, i) => card(from + i));
const players = [0, 1, 2].map((i) => ({ id: `p${i}`, name: `P${i}`, avatarUrl: 'c0', turnOrder: i }));
const g = () => useGameStore.getState();
const start = (n: number, spare: number) => {
  g().resetGame();
  useGameStore.setState({ cardQueue: cards(0, n), bufferCards: cards(n, spare), cardCountTarget: n, turnRotation: { players, currentIndex: 0 }, sessionPhase: 'play' });
};

describe('skips do not use up the game', () => {
  beforeEach(() => start(5, 3));

  it('a skip keeps the count and the player, and brings in a spare card', () => {
    g().skipCard();
    expect(g()).toMatchObject({ cardsPlayed: 0, cardCountTarget: 5, currentCardIndex: 1, skippedCount: 1 });
    expect(g().turnRotation.currentIndex).toBe(0);
    expect(g().cardQueue).toHaveLength(6);
    expect(g().bufferCards).toHaveLength(2);
  });

  it('five cards are still played after three skips, with no repeats', () => {
    const seen: string[] = [];
    for (let i = 0; g().sessionPhase === 'play'; i++) { seen.push(g().cardQueue[g().currentCardIndex].id); if (i % 2 === 0 && i < 6) g().skipCard(); else g().dismissCard(); }
    expect(g().cardsPlayed).toBe(5);
    expect(seen).toHaveLength(8);
    expect(new Set(seen).size).toBe(8);
  });

  it('with no spare cards the game gets shorter and still ends on the last card', () => {
    start(3, 0);
    g().skipCard();
    expect(g()).toMatchObject({ cardsPlayed: 0, cardCountTarget: 2, sessionPhase: 'play' });
    g().trashCard();
    g().dismissCard();
    expect(g()).toMatchObject({ cardsPlayed: 1, cardCountTarget: 1, sessionPhase: 'end' });
  });

  it.each(['skipCard', 'trashCard'] as const)('Undo and Previous card take back a %s fully', (move) => {
    for (const spare of [3, 0]) for (const back of ['undoLastCard', 'prevCard'] as const) {
      start(5, spare);
      g().dismissCard();
      const { cardQueue, bufferCards, cardCountTarget, cardsPlayed, currentCardIndex, skippedCount } = g();
      g()[move]();
      g()[back]();
      expect(g()).toMatchObject({ cardQueue, bufferCards, cardCountTarget, cardsPlayed, currentCardIndex, skippedCount });
    }
  });
});

describe('Keep going', () => {
  it('adds 30 unseen cards, passes the phone and keeps the count going', () => {
    start(5, 50);
    for (let i = 0; i < 5; i++) g().dismissCard();
    expect(g().sessionPhase).toBe('end');
    g().keepGoing();
    const s = g();
    expect(s).toMatchObject({ sessionPhase: 'play', cardsPlayed: 5, currentCardIndex: 5, showPassPrompt: true, extended: true });
    expect(s.cardQueue[5]).toBeDefined();
    const normal = s.cardQueue.filter((c) => c.cardType !== 'wild').map((c) => c.id);
    expect(normal).toHaveLength(35);
    expect(new Set([...normal, ...s.bufferCards.map((c) => c.id)]).size).toBe(55);
    expect(s.cardCountTarget).toBe(s.cardQueue.length);
    expect(s.prevCard()).toBe(false);
  });

  it('does nothing when every card was played', () => {
    start(1, 0);
    g().dismissCard();
    g().keepGoing();
    expect(g().sessionPhase).toBe('end');
    expect([moreCards(0), moreCards(12), moreCards(90)]).toEqual([0, 12, 30]);
  });
});

describe('which cards a shorter game gets', () => {
  it('deals 30, 60 or all, never more than there are', () => {
    expect([gameCards(133, 30), gameCards(133, 60), gameCards(133, 'all'), gameCards(27, 30)]).toEqual([30, 60, 133, 27]);
  });

  it('holds back the newest seen cards, and always leaves enough for a game', () => {
    expect(holdBack(['a', 'b', 'c', 'd'], 2, ['a', 'x', 'b', 'c'])).toEqual(['b', 'c']);
    expect(holdBack(['a', 'b'], 2, ['a', 'b'])).toEqual([]);
  });

  it('changing the next cards does not lose any', () => {
    const r = focusUpcoming(cards(0, 5), [card(10, 5), card(11, 5)].map((c) => ({ ...c, category: 'deep_philosophical' as const })), 0, 'deep');
    expect(new Set([...r.queue, ...r.buffer].map((c) => c.id)).size).toBe(7);
  });
});
