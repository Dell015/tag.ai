import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setAgeLock } from '../age';
import { ADULT_OK_MS, clearSignupDraft, readSignupDraft, saveSignupDraft } from '../signup-draft';

const NOW = 1_800_000_000_000;
let store: Record<string, string> = {};
beforeEach(() => {
  store = {};
  vi.stubGlobal('window', { localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } } });
});

describe('sign up draft', () => {
  it('is empty at first', () => expect(readSignupDraft(NOW)).toEqual({ name: '', avatar: null, adult: false }));

  it('brings back the nickname, colour and passed age check', () => {
    saveSignupDraft({ adultAt: NOW });
    saveSignupDraft({ name: 'Rica' });
    saveSignupDraft({ avatar: 'c3' });
    expect(readSignupDraft(NOW + 60_000)).toEqual({ name: 'Rica', avatar: 'c3', adult: true });
  });

  it('asks the age again after an hour, and keeps the nickname', () => {
    saveSignupDraft({ adultAt: NOW, name: 'Rica' });
    expect(readSignupDraft(NOW + ADULT_OK_MS - 1).adult).toBe(true);
    expect(readSignupDraft(NOW + ADULT_OK_MS)).toMatchObject({ name: 'Rica', adult: false });
  });

  it('an under-18 answer on this phone wins', () => {
    saveSignupDraft({ adultAt: NOW });
    setAgeLock(NOW);
    expect(readSignupDraft(NOW + 1000).adult).toBe(false);
  });

  it('ignores a time in the future and broken data', () => {
    saveSignupDraft({ adultAt: NOW + 5000 });
    expect(readSignupDraft(NOW).adult).toBe(false);
    for (const bad of ['{', 'null', '3', '{"name":5,"avatar":"p:x","adultAt":"1"}']) {
      store['tagai-signup'] = bad;
      expect(readSignupDraft(NOW)).toEqual({ name: '', avatar: null, adult: false });
    }
  });

  it('is gone once cleared', () => {
    saveSignupDraft({ name: 'Rica', adultAt: NOW });
    clearSignupDraft();
    expect(store).toEqual({});
  });
});
