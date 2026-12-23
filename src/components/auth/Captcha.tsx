'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, type RefObject } from 'react';
import { CAPTCHA_FAILED, CAPTCHA_KEY, PassBox, captchaOn, loadTurnstile, type Turnstile } from '@/lib/captcha';

export interface CaptchaHandle { take: () => Promise<string | null> }

/** Long enough to solve the check by hand when Cloudflare asks for it. */
const WAIT_MS = 45_000;

/** The Cloudflare check. Nothing shows unless Cloudflare wants the player to tap something. Renders nothing while it is off. */
export const Captcha = forwardRef<CaptchaHandle, { action: string }>(function Captcha({ action }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const passes = useRef(new PassBox());
  const live = useRef<{ api: Turnstile; id: string } | null>(null);
  const fails = useRef(0);
  const start = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!captchaOn) return;
    let gone = false;
    const pass = passes.current;
    start.current = () => {
      loadTurnstile().then((api) => {
        if (gone || live.current || !box.current) return;
        const id = api.render(box.current, {
          sitekey: CAPTCHA_KEY, theme: 'dark', size: 'flexible', appearance: 'interaction-only', language: 'en', action,
          callback: (token) => { fails.current = 0; pass.give(token); },
          'expired-callback': () => pass.clear(),
          // Cloudflare tries again by itself. After three failures the player is told instead of waiting.
          'error-callback': () => { fails.current += 1; pass.clear(fails.current >= 3); return true; },
        });
        live.current = { api, id };
      }, () => { if (!gone) pass.clear(true); });
    };
    start.current();
    return () => { gone = true; pass.clear(true); if (live.current) live.current.api.remove(live.current.id); live.current = null; };
  }, [action]);

  useImperativeHandle(ref, () => ({
    take: async () => {
      if (!live.current) start.current();
      const p = await passes.current.take(WAIT_MS);
      // The pass is used up either way, so the next one starts loading now.
      if (live.current) live.current.api.reset(live.current.id);
      return p;
    },
  }), []);

  return captchaOn ? <div ref={box} className="mt-4 [&:not(:has(iframe))]:mt-0" /> : null;
});

/** Runs a sign in call with a fresh pass, or says that the check did not work. With the check off the call just runs. */
export async function withCaptcha<T extends { ok: boolean; error?: string }>(ref: RefObject<CaptchaHandle | null>, call: (token?: string) => Promise<T>): Promise<T | { ok: false; error: string }> {
  if (!captchaOn) return call();
  const token = await ref.current?.take();
  return token ? call(token) : { ok: false, error: CAPTCHA_FAILED };
}
