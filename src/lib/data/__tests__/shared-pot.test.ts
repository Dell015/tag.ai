import { describe, expect, it } from 'vitest';
import { codeFromScan } from '@/components/lobby/QrScanner';
import { DEFAULT_CONFIG, potFunded, skipTopics, type Room } from '@/lib/data/rooms';
import { roomPlan } from '@/lib/data/start-game';

const room = (over: Partial<Room> = {}): Room => ({
  code: 'ABC123', hostId: 'h', status: 'lobby', players: [], agreedPlayers: [], createdAt: 0, online: true,
  config: { ...DEFAULT_CONFIG, picks: { decks: ['barkada'], sources: [] }, pot: 10 }, ...over,
});

describe('shared pot', () => {
  it('a game no longer depends on a pot: it plays the picked cards once, for free (D95)', () => {
    const r = room({ paid: { a: 12, b: 8 } });
    expect(potFunded(r)).toBe(20);
    const plan = roomPlan(r);
    expect(plan.coins).toBe(0);
    expect(plan.cards).toBe(plan.pool.length);
    expect(plan.cards).toBeGreaterThan(20);
  });
  it('skip topics are everyone\'s picks together', () => {
    const r = room({ skips: { a: ['ex', 'money'], b: ['ex', 'work'] } });
    expect(skipTopics(r).sort()).toEqual(['ex', 'money', 'work']);
  });
  it('reads a room code from a scanned link or a bare code', () => {
    expect(codeFromScan('https://tag.ai/join?code=abc123')).toBe('ABC123');
    expect(codeFromScan(' xy7k2m ')).toBe('XY7K2M');
    expect(codeFromScan('https://example.com/')).toBeNull();
  });
});
