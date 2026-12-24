'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useIntroStore } from '@/stores/intro-store';
import { Button, Logo, AvatarPicker, DeckFan, Icon, Splash } from '@/components/ui';
import { AuthField, AuthShell, Divider, ErrorNote, GoogleButton, PlayerCard } from '@/components/auth/AuthParts';
import { Captcha, withCaptcha, type CaptchaHandle } from '@/components/auth/Captcha';
import { CodeForm } from '@/components/auth/CodeForm';
import { ResetPassword } from '@/components/auth/ResetPassword';
import { emailLooksValid, suggestEmailFix } from '@/lib/email-hint';
import { useProfileStore, WELCOME_COINS } from '@/stores/profile-store';
import { useHydrated } from '@/lib/hydration';
import { supabaseConfigured } from '@/lib/supabase/config';
import { useAccountStore } from '@/stores/account-store';
import { BLOCKED_TEXT, codeLoginEnabled, completeProfile, confirmAdult, emailsOn, googleAvailable, resendSignUpCode, sendEmailCode, signInWithGoogle, signInWithPassword, signUpWithPassword, verifyEmailCode, type Result } from '@/lib/supabase/account';
import { refreshAccount } from '@/components/AuthSync';
import { AgeForm } from '@/components/AgeForm';
import { ageLockLeft, lockText, setAgeLock } from '@/lib/age';
import { clearSignupDraft, readSignupDraft, saveSignupDraft } from '@/lib/signup-draft';
import { googleWorksHere } from '@/lib/install';
import { copyAppLink } from '@/lib/copy-link';

function WelcomeInner() {
  const router = useRouter();
  // Read after mount: useSearchParams would force a client-only render and cause a hydration mismatch here.
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => { setNext(new URLSearchParams(window.location.search).get('next')); }, []);
  const hydrated = useHydrated();
  // `elsewhere`: opened inside Messenger or Instagram, where Google would only show an error.
  const [google, setGoogle] = useState<'off' | 'on' | 'elsewhere'>('off');
  useEffect(() => { void googleAvailable().then((on) => setGoogle(!on ? 'off' : googleWorksHere(navigator.userAgent) ? 'on' : 'elsewhere')); }, []);
  const existing = useProfileStore((s) => s.profile);
  const createProfile = useProfileStore((s) => s.createProfile);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('c0');
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6 | 7>(0); // 0 intro, 1 age, 2 name, 3 closed, 4 email code, 5 code, 6 account (Google or password), 7 forgot password
  const account = useAccountStore();
  const [email, setEmail] = useState('');
  /** The code on step 5 confirms a new account, instead of signing in. */
  const [confirming, setConfirming] = useState(false);
  const captcha = useRef<CaptchaHandle>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [adultOk, setAdultOk] = useState(false);
  const [lockLeft, setLockLeft] = useState(0);
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(true);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [dealt, setDealt] = useState(false);
  // Left halfway: the nickname and colour come back, and a passed age check is not asked again for an hour. This runs
  // first, so the effects below (Google's answer, the age lock, a signed in account) can still pick another step.
  useEffect(() => {
    const d = readSignupDraft();
    if (d.name) setName(d.name);
    if (d.avatar) setAvatar(d.avatar);
    if (d.adult) { setAdultOk(true); setStep(supabaseConfigured ? 6 : 2); }
  }, []);
  useEffect(() => { if (existing) clearSignupDraft(); }, [existing]);
  // Google sends the player back with a reason when it did not work, for example a blocked account.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), h = new URLSearchParams(window.location.hash.slice(1));
    const why = q.get('error_description') ?? h.get('error_description');
    if (!why) return;
    setCreating(false); setStep(6);
    setError(/banned/i.test(why) ? BLOCKED_TEXT : 'Google sign in did not finish. Try again.');
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  useEffect(() => { const left = ageLockLeft(); if (left > 0) { setLockLeft(left); setStep(3); } }, []);

  // Signed in but no nickname yet (for example the tab was closed after the code): go straight to the name step.
  useEffect(() => {
    if (supabaseConfigured && account.status === 'signedIn' && account.needsProfile) setStep(2);
  }, [account.status, account.needsProfile]);

  // Back from Google: the age answer given before leaving is saved now.
  useEffect(() => {
    if (!supabaseConfigured || account.status !== 'signedIn' || account.adultConfirmed) return;
    let flagged = false;
    try { flagged = sessionStorage.getItem('tagai-adult-ok') === '1'; } catch { /* private mode */ }
    if (!flagged) return;
    try { sessionStorage.removeItem('tagai-adult-ok'); } catch { /* private mode */ }
    void confirmAdult().then(() => refreshAccount());
  }, [account.status, account.adultConfirmed]);

  // Already has a profile: straight on. In an effect, because changing the page while drawing this one is an error in React.
  const inside = hydrated && !!existing && !(supabaseConfigured && account.status === 'loading');
  useEffect(() => {
    if (!inside) return;
    const to = new URLSearchParams(window.location.search).get('next');
    router.replace(to?.startsWith('/') ? to : '/');
  }, [inside, router]);

  if (!hydrated) return <Splash />;
  if (supabaseConfigured && account.status === 'loading') return <Splash />;
  const dest = next && next.startsWith('/') ? next : '/';
  if (existing) return <Splash />;

  const valid = name.trim().length >= 2;
  /** Signed in: load the account, then pick a nickname or go on playing. */
  const finish = async () => {
    if (adultOk) await confirmAdult();
    await refreshAccount();
    const now = useAccountStore.getState();
    if (now.status === 'signedOut') return; // blocked, BlockedNotice says so
    if (now.needsProfile) setStep(2); else { useIntroStore.getState().show('short'); router.replace(dest); }
  };

  if (step === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip px-5 safe-top safe-bottom">
        <Logo className="text-3xl" />
        <DeckFan className="mt-8" />
        <h1 className="mt-12 text-[3rem] leading-[0.95]">
          Pass the phone.<br />Answer the card.<br />Take the shot.
        </h1>
        <p className="mt-4 max-w-[18rem] text-lg text-muted">A drinking game for the barkada, on one phone.</p>
        <div className="mt-auto space-y-3 pt-8">
          <Button size="lg" full onClick={() => setStep(1)}>Get started</Button>
          {supabaseConfigured && <Button full variant="secondary" onClick={() => { setError(''); setCreating(false); setStep(6); }}>Sign in</Button>}
          <p className="text-center text-sm text-muted">For ages 18 and up. Drink responsibly.</p>
        </div>
      </main>
    );
  }

  if (step === 1) {
    return (
      <AuthShell step={1} onBack={() => setStep(0)} title="When were you born?" subtitle="TagAi is a drinking game, so it is for adults only.">
        <AgeForm
          onAdult={() => { saveSignupDraft({ adultAt: Date.now() }); setAdultOk(true); setCreating(true); setStep(supabaseConfigured ? 6 : 2); }}
          onUnderage={() => { clearSignupDraft(); setAgeLock(); setLockLeft(ageLockLeft()); setStep(3); }}
        />
      </AuthShell>
    );
  }

  if (step === 3) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 safe-top safe-bottom">
        <h1 className="text-6xl">TagAi is for adults.</h1>
        <p className="mt-4 text-lg text-muted">Come back when you&apos;re 18.{lockLeft > 0 && <> You can try again in {lockText(lockLeft)}.</>}</p>
      </div>
    );
  }

  if (step === 4) {
    const emailOk = emailLooksValid(email);
    return (
      <AuthShell step={2} onBack={() => { setError(''); setStep(6); }} title="What is your email?" subtitle="We send you a code. No password to remember.">
        <form className="mt-6 flex flex-1 flex-col" noValidate onSubmit={async (e) => {
          e.preventDefault();
          if (!emailOk || busy) return;
          setBusy(true); setError('');
          const r = await withCaptcha(captcha, (t) => sendEmailCode(email, t));
          setBusy(false);
          if (r.ok) { setConfirming(false); setStep(5); } else setError(r.error ?? 'Could not send the code.');
        }}>
          <AuthField label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
          {error && <ErrorNote>{error}</ErrorNote>}
          <Captcha ref={captcha} action="code" />
          <div className="mt-auto pt-8">
            <Button size="lg" full type="submit" disabled={!emailOk || busy}>{busy ? 'Sending' : 'Send code'}</Button>
          </div>
        </form>
      </AuthShell>
    );
  }

  if (step === 5) {
    return (
      <CodeForm step={2} email={email.trim()} onBack={() => { setError(''); setStep(confirming ? 6 : 4); }} verify={(c) => verifyEmailCode(email, c)}
        resend={(t) => (confirming ? resendSignUpCode(email, t) : sendEmailCode(email, t))} onDone={finish} />
    );
  }

  if (step === 7) return <ResetPassword email={email} onEmail={setEmail} onBack={() => { setError(''); setStep(6); }} onDone={finish} />;

  if (step === 6) {
    const fix = suggestEmailFix(email);
    const pwOk = password.length >= 8;
    const submit = async () => {
      if (busy) return;
      const eErr = emailLooksValid(email) ? null : 'Enter your full email, like you@email.com.';
      const pErr = creating ? (pwOk ? null : 'Use at least 8 characters.') : (password ? null : 'Enter your password.');
      setEmailErr(eErr); setPwErr(pErr); setError('');
      if (eErr || pErr) return;
      setBusy(true);
      const r: Result & { needsCode?: boolean } = await withCaptcha(captcha, (t) => (creating ? signUpWithPassword(email, password, t) : signInWithPassword(email, password, t)));
      if (!r.ok) { setBusy(false); setError(r.error ?? 'Something went wrong. Try again.'); return; }
      if (r.needsCode) {
        // A new account already got its code. An old one that was never confirmed needs a new code first.
        if (!creating) { const again = await withCaptcha(captcha, (t) => resendSignUpCode(email, t)); if (!again.ok) { setBusy(false); setError(again.error ?? 'Could not send the code.'); return; } }
        setBusy(false); setConfirming(true); setStep(5);
        return;
      }
      await finish();
      setBusy(false);
    };
    return (
      <AuthShell
        step={2} progress={creating} onBack={() => { setError(''); setStep(adultOk ? 1 : 0); }}
        title={creating ? 'Make your account' : 'Welcome back'}
        subtitle={creating ? <span className="inline-flex items-center gap-2"><span style={{ animationDelay: '250ms' }} className="seat-pop flex h-8 w-8 items-center justify-center rounded-full bg-accent text-onaccent"><Icon name="coin" size={18} /></span>Get {WELCOME_COINS} coins after your first game.</span> : 'Sign in to get your coins and decks back.'}
      >
        {google !== 'off' && (
          <div className="mt-6">
            {google === 'elsewhere' ? (
              <div className="flex items-center gap-3 rounded-xl border-2 border-line py-3 pl-4 pr-3">
                <p className="flex-1 text-base leading-snug text-muted">For Google sign in, open TagAi in Chrome or Safari.</p>
                <Button variant="secondary" className="shrink-0 px-4" onClick={() => void copyAppLink()}>Copy link</Button>
              </div>
            ) : <GoogleButton disabled={busy} onClick={async () => {
              setError('');
              try { if (adultOk) sessionStorage.setItem('tagai-adult-ok', '1'); } catch { /* private mode */ }
              const r = await signInWithGoogle(next ?? undefined);
              if (!r.ok) setError(r.error ?? 'Google sign in is not available right now.');
            }} />}
            <Divider>or use your email</Divider>
          </div>
        )}
        <form className={`${google !== 'off' ? '' : 'mt-6 '}flex flex-1 flex-col`} noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div className="space-y-4">
            <AuthField
              label="Email" type="email" inputMode="email" autoComplete="email" value={email} placeholder="you@email.com" error={emailErr}
              onChange={(e) => { setEmail(e.target.value); setEmailErr(null); }}
              helper={fix && !emailErr ? <button type="button" className="font-bold text-accent underline" onClick={() => setEmail(fix)}>Did you mean {fix}?</button> : undefined}
            />
            <AuthField
              label="Password" type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password} placeholder={creating ? 'New password' : 'Your password'} error={pwErr}
              onChange={(e) => { setPassword(e.target.value); setPwErr(null); }}
              helper={creating && !pwErr ? <span className={`flex items-center gap-1.5 ${pwOk ? 'text-ok' : ''}`}><Icon name={pwOk ? 'check' : 'minus'} size={16} />8 or more characters</span> : undefined}
            />
          </div>
          {!creating && emailsOn && <button type="button" disabled={busy} onClick={() => { setError(''); setStep(7); }} className="mt-1 min-h-tap self-start text-base font-bold text-muted underline">Forgot password?</button>}
          {error && <ErrorNote>{error}</ErrorNote>}
          <Captcha ref={captcha} action={creating ? 'signup' : 'signin'} />
          <div className="mt-auto pt-8">
            <Button size="lg" full type="submit" disabled={busy || !email.trim() || !password}>{busy ? 'One moment' : creating ? 'Create account' : 'Sign in'}</Button>
            <button type="button" disabled={busy} onClick={() => { setCreating(!creating); setError(''); setEmailErr(null); setPwErr(null); }} className="mx-auto mt-3 block py-2 text-base font-bold text-muted underline">{creating ? 'Already have an account? Sign in' : 'New here? Make an account'}</button>
            {creating && <p className="text-center text-sm text-muted">By continuing you accept the <Link href="/legal/terms" className="underline">Terms</Link> and <Link href="/legal/privacy" className="underline">Privacy</Link> notes.</p>}
            {codeLoginEnabled && <button type="button" className="mx-auto mt-2 block py-2 text-base font-bold text-muted underline" onClick={() => { setError(''); setStep(4); }}>Email me a code instead</button>}
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell step={3} onBack={supabaseConfigured ? undefined : () => setStep(1)} title="Pick a nickname">
      <form className="mt-6 flex flex-1 flex-col" noValidate onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        if (!supabaseConfigured) { setDealt(true); await new Promise((r) => setTimeout(r, 700)); createProfile(name, avatar); useIntroStore.getState().show('short'); router.replace(dest); return; }
        setBusy(true); setError('');
        const r = await completeProfile(name.trim(), avatar);
        if (!r.ok) { setBusy(false); setError(r.error ?? 'Could not save your name.'); return; }
        setDealt(true);
        await new Promise((res) => setTimeout(res, 650));
        await refreshAccount();
        setBusy(false);
        useIntroStore.getState().show('short');
        router.replace(dest);
      }}>
        <PlayerCard name={name} avatar={avatar} dealt={dealt} />
        <div className="mt-5"><AuthField label="Nickname" value={name} maxLength={16} onChange={(e) => { setName(e.target.value); saveSignupDraft({ name: e.target.value }); }} placeholder="Nickname" autoComplete="nickname" /></div>
        <p className="mb-3 mt-5 text-base font-bold text-muted">Pick your colour</p>
        <AvatarPicker value={avatar} onChange={(a) => { setAvatar(a); saveSignupDraft({ avatar: a }); }} />
        <div className="mt-auto pt-8">
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button size="lg" full type="submit" className="mt-4" disabled={!valid || busy}>{busy ? 'Saving' : 'Start playing'}</Button>
          <p className="mt-3 text-center text-sm text-muted">By continuing you accept the <Link href="/legal/terms" className="underline">Terms</Link> and <Link href="/legal/privacy" className="underline">Privacy</Link> notes.</p>
        </div>
      </form>
    </AuthShell>
  );
}

export default function WelcomePage() {
  return <WelcomeInner />;
}
