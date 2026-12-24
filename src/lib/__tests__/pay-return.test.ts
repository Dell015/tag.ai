import { beforeEach, describe, expect, it, vi } from 'vitest';
import { keepGameForReturn, takeGameForReturn } from '../pay-return';

const NOW = 1_800_000_000_000;

describe('the game to go back to after paying', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
  });

  it('is given back once', () => {
    keepGameForReturn('AB12CD', NOW);
    expect(takeGameForReturn(NOW + 60_000)).toBe('AB12CD');
    expect(takeGameForReturn(NOW + 60_000)).toBeNull();
  });

  it('is forgotten after an hour, or when the next payment has no game', () => {
    keepGameForReturn('AB12CD', NOW);
    expect(takeGameForReturn(NOW + 60 * 60 * 1000)).toBeNull();
    keepGameForReturn('AB12CD', NOW);
    keepGameForReturn(null, NOW);
    expect(takeGameForReturn(NOW)).toBeNull();
  });

  it('only takes real game codes', () => {
    keepGameForReturn('../evil', NOW);
    expect(takeGameForReturn(NOW)).toBeNull();
    localStorage.setItem('tagai-pay-game', JSON.stringify({ game: '/x', at: NOW }));
    expect(takeGameForReturn(NOW)).toBeNull();
    localStorage.setItem('tagai-pay-game', 'not json');
    expect(takeGameForReturn(NOW)).toBeNull();
  });
});
