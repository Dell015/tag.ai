import { describe, expect, it } from 'vitest';
import { fitText } from '../share-image';

/** A stand-in canvas where every letter is half as wide as the text is tall. */
const canvas = () => {
  const c = { font: '', measureText: (t: string) => ({ width: t.length * Number(c.font) * 0.5 }) as TextMetrics };
  return c;
};
const fit = (text: string) => fitText(canvas(), text, String, 920, 370);

describe('the card on the shared picture', () => {
  it('stays big when it is short', () => {
    expect(fit('Who here lies the most?')).toMatchObject({ px: 64, lines: ['Who here lies the most?'] });
  });
  it('gets smaller until every word of a long card fits', () => {
    const text = 'word '.repeat(40).trim();
    const r = fit(text);
    expect(r.px).toBeLessThan(64);
    expect(r.lines.join(' ')).toBe(text);
    expect(r.lines.length * r.step).toBeLessThanOrEqual(370);
  });
  it('ends in ... when it is too long at any size', () => {
    const r = fit('word '.repeat(200).trim());
    expect(r.lines.at(-1)).toMatch(/word\.\.\.$/);
    expect(r.lines.length * r.step).toBeLessThanOrEqual(370);
  });
});
