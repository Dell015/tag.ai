import { describe, expect, it } from 'vitest';
import { installWay, shouldAsk } from '../install';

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
  it('says nothing when TagAi was opened from its icon', () => expect(installWay(IPHONE, true)).toBe('installed'));
  it('asks once, waits three days after "Not now", and never again after "I have it"', () => {
    const now = 1_800_000_000_000;
    expect(shouldAsk(null, now)).toBe(true);
    expect(shouldAsk(String(now - 86_400_000), now)).toBe(false);
    expect(shouldAsk(String(now - 4 * 86_400_000), now)).toBe(true);
    expect(shouldAsk('done', now)).toBe(false);
  });
});
