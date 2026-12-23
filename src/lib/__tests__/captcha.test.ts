import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PassBox, captchaOn } from '@/lib/captcha';

describe('sign in check', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('is off without a site key', () => { expect(captchaOn).toBe(false); });
  it('hands a pass out once', async () => {
    const b = new PassBox();
    b.give('a');
    expect(await b.take(10)).toBe('a');
    const next = b.take(10);
    vi.advanceTimersByTime(11);
    expect(await next).toBeNull();
  });
  it('waits for a pass that is still being made', async () => {
    const b = new PassBox();
    const p = b.take(1000);
    b.give('late');
    expect(await p).toBe('late');
  });
  it('a pass that ran out is not used', async () => {
    const b = new PassBox();
    b.give('old'); b.clear();
    const p = b.take(5);
    vi.advanceTimersByTime(6);
    expect(await p).toBeNull();
  });
  it('tells whoever waits when the check failed', async () => {
    const b = new PassBox();
    const p = b.take(60_000);
    b.clear(true);
    expect(await p).toBeNull();
  });
});
