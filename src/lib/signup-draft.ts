import { ageLockLeft } from './age';

/**
 * What someone typed in sign up, kept on this phone so leaving halfway does not start them over.
 * The birth date is never kept, only that the age check was passed, and only for an hour: the next person
 * to open the link on this phone has to answer for themselves.
 */
const KEY = 'tagai-signup';
export const ADULT_OK_MS = 60 * 60 * 1000;

interface Saved { name?: string; avatar?: string; adultAt?: number }

const read = (): Saved => {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? (v as Saved) : {};
  } catch { return {}; }
};

export function readSignupDraft(now: number = Date.now()): { name: string; avatar: string | null; adult: boolean } {
  const d = read();
  const since = typeof d.adultAt === 'number' ? now - d.adultAt : -1;
  return {
    name: typeof d.name === 'string' ? d.name.slice(0, 16) : '',
    avatar: typeof d.avatar === 'string' && /^c\d$/.test(d.avatar) ? d.avatar : null,
    adult: since >= 0 && since < ADULT_OK_MS && ageLockLeft(now) === 0,
  };
}

export function saveSignupDraft(patch: Saved): void {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })); } catch { /* private mode */ }
}

export function clearSignupDraft(): void {
  try { window.localStorage.removeItem(KEY); } catch { /* private mode */ }
}
