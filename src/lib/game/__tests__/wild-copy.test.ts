import { describe, it, expect } from 'vitest';
import { wildDescription, WILD_CARD_DEFINITIONS } from '../wild-cards';
import { ruleLine } from '../setup-options';
import { fillDrink, penaltyLine } from '../card-kinds';

describe('wild card copy', () => {
  it('swaps drinks for dares in non-drinking mode', () => {
    expect(fillDrink('Take {shot}. All {shots} double.', false)).toBe('Take a shot. All shots double.');
    expect(fillDrink('Take {shot}. All {shots} double.', true)).toBe('Take a dare. All dares double.');
    expect(penaltyLine(3, false)).toBe('Fail or refuse: take 3 shots');
    const truth = { cardType: 'question', kind: 'truth' } as const; const dare = { cardType: 'action', kind: 'dare' } as const;
    expect(penaltyLine(1, false, truth)).toBe('Refuse: take a shot');
    expect(penaltyLine(2, false, dare)).toBe('Fail or refuse: take 2 shots');
    expect(penaltyLine(1, true, truth)).toBe('Refuse: do a dare');
    expect(penaltyLine(1, true, dare)).toBe('Fail or refuse: answer a truth');
    expect(penaltyLine(1, true)).toBe('Fail or refuse: truth or dare');
    expect(penaltyLine(1, false, { ...truth, everyone: true })).toBe('Refuse: shot, truth or dare');
    expect(penaltyLine(1, true, { ...truth, everyone: true })).toBe('Refuse: truth or dare');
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
    const bad = libraryCards(true).filter((c) => c.id !== 'nodares-3' /* a slow dance with someone who agrees, approved in D100 */ && /\bdanc|\bfreeze\b|strike a pose/i.test(c.text) || (c.tool?.labels ?? []).some((l) => /danc/i.test(l)));
    expect(bad.map((c) => c.text)).toEqual([]);
    Object.values(WILD_CARD_DEFINITIONS).forEach((d) => expect(d.description).not.toMatch(/danc|freeze|pose/i));
  });
});
