import { describe, it, expect } from 'vitest';
import { buildLibrary, enoughPlayers, playOrder, startGame, tableCards } from '../start-game';
import { picksPool } from '../game-pool';
import { useGameStore } from '@/stores/game-store';
import { useSettingsStore } from '@/stores/settings-store';
import { DEFAULT_CONFIG, type Room } from '../rooms';

const p = (id: string, order: number) => ({ id, userId: id, displayName: id, avatarUrl: 'c0', turnOrder: order, agreedToRules: false });
const room = (ids: string[], agreed: string[]): Room => ({
  code: 'ABC123', hostId: 'a', status: 'lobby', players: ids.map(p), agreedPlayers: agreed, config: DEFAULT_CONFIG, createdAt: 0,
});

describe('enoughPlayers', () => {
  it('needs at least two players', () => expect(enoughPlayers(room(['a'], ['a']))).toBe(false));
  it('no longer waits for anyone to tap agree', () => expect(enoughPlayers(room(['a', 'b'], []))).toBe(true));
});

describe('playOrder', () => {
  it('follows the seats the host arranged, not who agreed first', () => {
    const r = room(['a', 'b', 'c'], ['c', 'a', 'b']);
    const seated = { ...r, players: r.players.map((x) => ({ ...x, turnOrder: { c: 0, a: 1, b: 2 }[x.userId] as number })) };
    const order = playOrder(seated);
    expect(order.map((x) => x.userId)).toEqual(['c', 'a', 'b']);
    expect(order.map((x) => x.turnOrder)).toEqual([0, 1, 2]);
  });
});

describe('tableCards', () => {
  const decks = ['chaos', 'life', 'deep', 'barkada', 'lovers', 'spicy', 'adult'] as const;
  const table = (ids: string[], skip: string[] = []): Room => ({ ...room(ids, []), config: { ...DEFAULT_CONFIG, comfortFilters: skip, picks: { decks: [...decks], sources: [] } } });

  it.each([[['a', 'b']], [['a', 'b', 'c']], [['a', 'b', 'c', 'd', 'e', 'f']]])('promises exactly the cards the game deals, for %j', (ids) => {
    const r = table(ids);
    const pool = picksPool({ decks: [...decks], sources: [] }, buildLibrary(), []);
    const trashed = [pool[0].id, pool[1].id];
    const promised = tableCards(pool, r, trashed);
    for (const length of ['all', 60, 30] as const) {
      useSettingsStore.setState({ gameLength: length });
      expect(startGame(r, trashed, { keepStatus: true })).toBe(true);
      const { cardQueue, bufferCards } = useGameStore.getState();
      const dealt = cardQueue.filter((c) => c.cardType !== 'wild');
      expect(dealt).toHaveLength(length === 'all' ? promised : length);
      // The rest waits for skips and Keep going, and no card is in both.
      expect(new Set([...dealt, ...bufferCards].map((c) => c.id)).size).toBe(promised);
    }
  });

  it('two players get fewer cards than six, because some cards need a bigger table', () => {
    const pool = picksPool({ decks: [...decks], sources: [] }, buildLibrary(), []);
    expect(tableCards(pool, table(['a', 'b']), [])).toBeLessThan(tableCards(pool, table(['a', 'b', 'c', 'd', 'e', 'f']), []));
  });
});
