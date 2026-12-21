import { describe, expect, it } from 'vitest';
import { DECLINE_REASONS, declineText } from '@/lib/data/decline-reasons';

describe('decline reasons (D97)', () => {
  it('every preset says what went wrong and fits the database limit', () => {
    for (const r of DECLINE_REASONS) { expect(r.text.length).toBeGreaterThan(30); expect(r.text.length).toBeLessThanOrEqual(400); }
  });
  it('adds the admin note after the preset and keeps it under 400 characters', () => {
    expect(declineText('amount', 'You sent 15.')).toMatch(/exact amount.*Note from TagAi: You sent 15\.$/);
    expect(declineText(null, 'Call me first.')).toBe('Note from TagAi: Call me first.');
    expect(declineText('none', 'x'.repeat(500)).length).toBe(400);
    expect(declineText(null, '  ')).toBe('');
  });
});
