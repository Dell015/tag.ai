import { describe, it, expect, afterEach } from 'vitest';
import { libraryCards, findCard } from '@/lib/data/card-pool';
import { setRemoteContent } from '@/lib/data/remote-content';
import type { QueuedCard } from '@/lib/game/escalation-engine';

const card = (id: string, adult = false): QueuedCard => ({ id, text: id, cardType: 'question', intensity: 1, category: 'hot_takes', topics: [], ...(adult ? { adult: true } : {}) });

afterEach(() => setRemoteContent(null));

describe('content from the database', () => {
  it('uses the bundled cards until the database content is loaded', () => {
    expect(libraryCards(false).length).toBeGreaterThan(100);
  });
  it('replaces the library once loaded, and keeps 18+ cards out while the setting is off', () => {
    setRemoteContent({ cards: [card('a'), card('b', true)] });
    expect(libraryCards(false).map((c) => c.id)).toEqual(['a']);
    expect(libraryCards(true).map((c) => c.id)).toEqual(['a', 'b']);
    expect(findCard('b', false)).toBeUndefined();
    expect(findCard('b', true)?.id).toBe('b');
  });
  it('goes back to the bundled copies when cleared', () => {
    setRemoteContent({ cards: [card('a')] });
    setRemoteContent(null);
    expect(libraryCards(false).length).toBeGreaterThan(100);
  });

  it('the old pack cards are ordinary library cards now', () => {
    expect(findCard('videoke-1', false)?.only).toBe('barkada');
    expect(findCard('afterdark-1', false)?.only).toBe('spicy');
    expect(findCard('afterdark-2', false)).toBeUndefined();
    expect(findCard('afterdark-2', true)?.adult).toBe(true);
  });
});
