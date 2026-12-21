import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_RECENT_NAMES, forgetName, namesToOffer, recentNames, rememberName } from '@/lib/recent-names';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  };
});

describe('recent names', () => {
  it('keeps the newest first, once each, ignoring case', () => {
    rememberName('Carlo'); rememberName('Bea'); rememberName('carlo ');
    expect(recentNames()).toEqual(['carlo', 'Bea']);
  });
  it('keeps at most 12', () => {
    for (let i = 0; i < 20; i++) rememberName(`P${i}`);
    expect(recentNames()).toHaveLength(MAX_RECENT_NAMES);
    expect(recentNames()[0]).toBe('P19');
  });
  it('can forget a name', () => {
    rememberName('Carlo'); rememberName('Bea');
    expect(forgetName('CARLO')).toEqual(['Bea']);
  });
  it('offers only names not already playing', () => {
    expect(namesToOffer(['Carlo', 'Bea', 'Migs'], ['bea', 'Host'])).toEqual(['Carlo', 'Migs']);
  });
  it('survives broken storage', () => {
    mem.set('tagai-recent-names', '{not json');
    expect(recentNames()).toEqual([]);
  });
});
