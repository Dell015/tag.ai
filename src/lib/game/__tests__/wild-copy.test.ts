import { describe, it, expect } from 'vitest';
import { wildDescription, WILD_CARD_DEFINITIONS } from '../wild-cards';
import { ruleLine } from '../setup-options';
import { fillDrink, penaltyText } from '../card-kinds';

describe('wild card copy', () => {
  it('swaps drinks for dares in non-drinking mode', () => {
    expect(fillDrink('Take {shot}. All {shots} double.', false)).toBe('Take a shot. All shots double.');
    expect(fillDrink('Take {shot}. All {shots} double.', true)).toBe('Take a dare. All dares double.');
    expect(penaltyText(3, false)).toBe('take 3 shots');
    expect(penaltyText(1, true)).toBe('answer a truth or do a dare the group picks');
    expect(penaltyText(1, true, { cardType: 'question', kind: 'truth' })).toBe('do a dare the group picks');
    expect(penaltyText(2, true, { cardType: 'action', kind: 'dare' })).toBe('answer 2 truths the group picks');
    expect(penaltyText(1, false, { cardType: 'question', kind: 'vote', everyone: true })).toBe('take a shot, or answer a truth or do a dare, your pick');
    expect(penaltyText(1, true, { cardType: 'question', kind: 'vote', everyone: true })).toBe('answer a truth or do a dare, your pick');
  });
  it('every wild card is a one-off challenge with a penalty of 2 or 3 shots', () => {
    const defs = Object.values(WILD_CARD_DEFINITIONS);
    expect(defs).toHaveLength(4);
    defs.forEach((d) => { expect([2, 3]).toContain(d.penalty); expect(wildDescription(d.type, false)).not.toMatch(/\{(?!drink)|next \d+ cards|immun/i); });
  });
  it('has no em dashes or exclamation marks in any description', () => {
    Object.values(WILD_CARD_DEFINITIONS).forEach((d) => {
      expect(d.description).not.toMatch(/[—!]/);
    });
  });
});

describe('ruleLine', () => {
  it('names the template', () => expect(ruleLine('Chaos', false)).toBe('Chaos rules'));
  it('falls back to classic', () => expect(ruleLine(null, false)).toBe('Classic rules'));
  it('says dares when not drinking', () => expect(ruleLine('Chaos', true)).toBe('Dares instead of drinks'));
});

describe('banned card ideas', () => {
  it('has no dance or freeze cards anywhere', async () => {
    const { libraryCards } = await import('@/lib/data/card-pool');
    const bad = libraryCards(true).filter((c) => /\bdanc|\bfreeze\b|strike a pose/i.test(c.text) || (c.tool?.labels ?? []).some((l) => /danc/i.test(l)));
    expect(bad.map((c) => c.text)).toEqual([]);
    Object.values(WILD_CARD_DEFINITIONS).forEach((d) => expect(d.description).not.toMatch(/danc|freeze|pose/i));
  });
});
