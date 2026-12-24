import { describe, expect, it } from 'vitest';
import { cleanMessage, deviceOf, screenOf, spotOf } from '../error-log';

describe('crash log: nothing personal goes along', () => {
  it('hides game codes, deck ids and queries', () => {
    expect(screenOf('/game/AB12CD/play?x=1')).toBe('/game/*/play');
    expect(screenOf('/r/ABC123')).toBe('/r/*');
    expect(screenOf('/stacks/in-game/spicy')).toBe('/stacks/in-game/*');
    expect(screenOf('/stacks/8b1f-22')).toBe('/stacks/*');
    expect(screenOf('/stacks/liked')).toBe('/stacks/liked');
    expect(screenOf('/me/settings')).toBe('/me/settings');
  });
  it('removes emails and long numbers', () => {
    expect(cleanMessage('TypeError: bad ana@mail.com 09171234567')).toBe('TypeError: bad (email) (number)');
  });
  it('keeps file names and lines only', () => {
    expect(spotOf('TypeError: x\n    at a (https://tag-ai-omega.vercel.app/_next/static/chunks/12-ab.js:1:2345)\n    at b (https://x.y/z.js?v=1:3:4)')).toBe('12-ab.js:1:2345 < z.js:3:4');
  });
  it('names the kind of phone, not the phone', () => {
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe('iPhone 18, Safari');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 14; SM-A146P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toBe('Android 14, Chrome');
  });
});
