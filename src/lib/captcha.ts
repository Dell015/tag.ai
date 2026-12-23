/**
 * Cloudflare Turnstile, the "are you a person" check (D102). Off until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set: then
 * nothing is loaded and the sign in forms work as before. docs/AUTH_SETUP.md has the order to switch it on.
 */
export const CAPTCHA_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';
export const captchaOn = CAPTCHA_KEY !== '';
export const CAPTCHA_FAILED = 'We could not check your browser. Reload the page and try again.';

interface Options {
  sitekey: string; theme: 'dark'; size: 'flexible'; appearance: 'interaction-only'; language: string; action: string;
  callback: (token: string) => void; 'error-callback': (code: string) => boolean; 'expired-callback': () => void;
}
export interface Turnstile { render: (box: HTMLElement, o: Options) => string; reset: (id: string) => void; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<Turnstile> | null = null;

/** Adds Cloudflare's script once. A failed load (no internet, blocked) can be tried again. */
export function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<Turnstile>((ok, no) => {
    const s = document.createElement('script');
    s.src = SRC; s.async = true;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : no(new Error('No turnstile')));
    s.onerror = () => no(new Error('Turnstile did not load'));
    document.head.appendChild(s);
  }).catch((e: unknown) => { loading = null; throw e; });
  return loading;
}

/** Holds the newest pass and hands it out once. A pass works for one request and about five minutes. */
export class PassBox {
  private pass: string | null = null;
  private waiting: ((p: string | null) => void)[] = [];
  give(p: string) { const w = this.waiting.shift(); if (w) w(p); else this.pass = p; }
  /** The check failed or a pass ran out. Anyone waiting is told only when `failed`. */
  clear(failed = false) { this.pass = null; if (failed) this.waiting.splice(0).forEach((w) => w(null)); }
  take(waitMs: number): Promise<string | null> {
    if (this.pass) { const p = this.pass; this.pass = null; return Promise.resolve(p); }
    return new Promise((ok) => {
      const done = (p: string | null) => { clearTimeout(timer); ok(p); };
      const timer = setTimeout(() => { this.waiting = this.waiting.filter((w) => w !== done); ok(null); }, waitMs);
      this.waiting.push(done);
    });
  }
}
