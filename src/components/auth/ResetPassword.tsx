'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '@/components/ui';
import { AuthField, AuthShell, ErrorNote } from '@/components/auth/AuthParts';
import { Captcha, withCaptcha, type CaptchaHandle } from '@/components/auth/Captcha';
import { CodeForm } from '@/components/auth/CodeForm';
import { emailLooksValid } from '@/lib/email-hint';
import { pickingPassword, sendResetCode, setNewPassword, stopPicking, verifyResetCode } from '@/lib/supabase/account';
import { refreshAccount } from '@/components/AuthSync';

/**
 * Forgot password: email, code, new password, signed in (D102). A code and not a link, because a link opens in the
 * browser, and TagAi on the Home Screen does not share its sign in with the browser.
 */
export function ResetPassword({ email, onEmail, onBack, onDone }: { email: string; onEmail: (v: string) => void; onBack: () => void; onDone: () => Promise<void> }) {
  const [at, setAt] = useState<'email' | 'code' | 'password'>('email');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const captcha = useRef<CaptchaHandle>(null);
  const to = email.trim();
  // Left after the code but before saving: they are signed in with the old password.
  useEffect(() => () => { if (pickingPassword()) { stopPicking(); void refreshAccount(); } }, []);

  if (at === 'code') {
    return (
      <CodeForm step={1} progress={false} email={to} sub={`Sent to ${to} if it has an account. Check spam too.`} onBack={() => setAt('email')}
        verify={(code) => verifyResetCode(to, code)} resend={(t) => sendResetCode(to, t)} onDone={() => setAt('password')} />
    );
  }

  if (at === 'password') {
    const ok = pw.length >= 8;
    const save = async () => {
      if (!ok || busy) return;
      setBusy(true); setError('');
      const r = await setNewPassword(pw);
      if (!r.ok) { setBusy(false); setError(r.error ?? 'Could not save it. Try again.'); return; }
      await onDone();
      setBusy(false);
    };
    return (
      <AuthShell step={1} progress={false} title="Pick a new password" subtitle="Your other phones are signed out.">
        <form className="mt-6 flex flex-1 flex-col" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
          {/* Lets the phone save the new password under the right email. */}
          <input type="text" name="username" autoComplete="username" value={to} readOnly hidden />
          <AuthField label="New password" type="password" autoComplete="new-password" value={pw} placeholder="New password" onChange={(e) => { setPw(e.target.value); setError(''); }}
            helper={<span className={`flex items-center gap-1.5 ${ok ? 'text-ok' : ''}`}><Icon name={ok ? 'check' : 'minus'} size={16} />8 or more characters</span>} />
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="mt-auto pt-8"><Button size="lg" full type="submit" disabled={!ok || busy}>{busy ? 'Saving' : 'Save password'}</Button></div>
        </form>
      </AuthShell>
    );
  }

  const ok = emailLooksValid(email);
  const send = async () => {
    if (!ok || busy) return;
    setBusy(true); setError('');
    const r = await withCaptcha(captcha, (t) => sendResetCode(to, t));
    setBusy(false);
    if (r.ok) setAt('code'); else setError(r.error ?? 'Could not send the code.');
  };
  return (
    <AuthShell step={1} progress={false} onBack={onBack} title="Reset your password" subtitle="We send a code to your email.">
      <form className="mt-6 flex flex-1 flex-col" noValidate onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <AuthField label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => onEmail(e.target.value)} placeholder="you@email.com" />
        {error && <ErrorNote>{error}</ErrorNote>}
        <Captcha ref={captcha} action="reset" />
        <div className="mt-auto pt-8"><Button size="lg" full type="submit" disabled={!ok || busy}>{busy ? 'Sending' : 'Send code'}</Button></div>
      </form>
    </AuthShell>
  );
}
