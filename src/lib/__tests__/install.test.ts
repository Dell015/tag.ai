import { describe, expect, it } from 'vitest';
import { googleWorksHere, installWay, iosStart, shouldAsk } from '../install';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

describe('asking to install', () => {
  it('knows how each browser can add the icon', () => {
    expect(installWay(IPHONE, false)).toBe('ios');
    expect(installWay(ANDROID, false)).toBe('android');
    expect(installWay(`${IPHONE} [FBAN/MessengerForiOS;FBAV/500.0]`, false)).toBe('inapp');
    expect(installWay(`${ANDROID} Instagram 300.0`, false)).toBe('inapp');
    expect(installWay('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0', false)).toBe('none');
  });
  it('knows where the first tap is on every iPhone browser', () => {
    const safari = (v: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v} Mobile/15E148 Safari/604.1`;
    expect(iosStart(safari('27.1'))).toBe('menu');
    expect(iosStart(safari('28.0'))).toBe('menu');
    expect(iosStart(safari('26.4'))).toBe('dots');
    expect(iosStart(safari('18.6'))).toBe('share');
    expect(iosStart(safari('16.4'))).toBe('share');
    expect(iosStart('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1')).toBe('chrome');
    expect(iosStart('Mozilla/5.0 (iPhone; CPU iPhone OS 17_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 EdgiOS/131.0.2903.92 Mobile/15E148 Safari/605.1.15')).toBe('other');
    expect(iosStart('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', 5)).toBe('ipad');
  });
  it('does not offer Google inside Messenger or Instagram, where Google refuses', () => {
    expect(googleWorksHere(IPHONE)).toBe(true);
    expect(googleWorksHere(ANDROID)).toBe(true);
    expect(googleWorksHere(`${IPHONE} [FBAN/MessengerForiOS;FBAV/500.0]`)).toBe(false);
    expect(googleWorksHere(`${ANDROID} Instagram 300.0`)).toBe(false);
  });
  it('says nothing when TagAi was opened from its icon', () => expect(installWay(IPHONE, true)).toBe('installed'));
  it('asks once, waits three days after "Not now", and never again after "I have it"', () => {
    const now = 1_800_000_000_000;
    expect(shouldAsk(null, now)).toBe(true);
    expect(shouldAsk(String(now - 86_400_000), now)).toBe(false);
    expect(shouldAsk(String(now - 4 * 86_400_000), now)).toBe(true);
    expect(shouldAsk('done', now)).toBe(false);
  });
});
