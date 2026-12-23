'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { AuthField, AuthShell, ErrorNote } from '@/components/auth/AuthParts';
import { Captcha, withCaptcha, type CaptchaHandle } from '@/components/auth/Captcha';
import type { Result } from '@/lib/supabase/account';

/** Supabase refuses a second code to the same email within a minute. */
const WAIT = 60;

/** The code from the email: signing in, confirming a new account and resetting a password all use it. */
export function CodeForm({ email, sub, step, progress = true, onBack, verify, resend, onDone }: {
  email: string; sub?: string; step: number; progress?: boolean; onBack: () => void;
  verify: (code: string) => Promise<Result>; resend: (captcha?: string) => Promise<Result>; onDone: () => Promise<void> | void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [left, setLeft] = useState(WAIT);
  const captcha = useRef<CaptchaHandle>(null);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const ok = /^\d{6,8}$/.test(code);
  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true); setError('');
    const r = await verify(code);
    if (!r.ok) { setBusy(false); setError(r.error ?? 'That code did not work.'); return; }
    await onDone();
    setBusy(false);
  };
  const again = async () => {
    setBusy(true); setError('');
    const r = await withCaptcha(captcha, resend);
    setBusy(false);
    if (!r.ok) { setError(r.error ?? 'Could not send the code.'); return; }
    setCode(''); setLeft(WAIT);
  };
  return (
    <AuthShell step={step} progress={progress} onBack={onBack} title="Enter your code" subtitle={sub ?? <>We sent it to {email}. Check spam if you do not see it.</>}>
      <form className="mt-6 flex flex-1 flex-col" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <AuthField label="Code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="6 digit code" className="tracking-widest" />
        {error && <ErrorNote>{error}</ErrorNote>}
        <Captcha ref={captcha} action="code" />
        <div className="mt-auto space-y-3 pt-8">
          <Button size="lg" full type="submit" disabled={!ok || busy}>{busy ? 'Checking' : 'Continue'}</Button>
          <Button full type="button" variant="secondary" disabled={busy || left > 0} onClick={() => void again()}>{left > 0 ? `New code in ${left}s` : 'Send new code'}</Button>
        </div>
      </form>
    </AuthShell>
  );
}
