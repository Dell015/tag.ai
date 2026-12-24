'use client';
import { useAccountStore } from '@/stores/account-store';
import { signOutServer } from '@/lib/supabase/account';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Button, ConfirmSheet, InfoTip, ListRow, Plate, Screen, Section, SegmentedControl, Sheet, TextField, Toggle, toast } from '@/components/ui';
import { DeleteAccount } from '@/components/DeleteAccount';
import { InstallWindow, useInstall } from '@/components/InstallWindow';
import { installNow } from '@/lib/install';
import { BUILD } from '@/lib/build';
import { TopicPicker } from '@/components/TopicPicker';
import type { InfoKey } from '@/lib/copy/info';
import { MAX_CUSTOM_RULES } from '@/lib/game/setup-options';
import { useSettingsStore, type MotionPref, type TextSize } from '@/stores/settings-store';
import { useProfileStore } from '@/stores/profile-store';
import { useWalletStore } from '@/stores/wallet-store';

/** Where feedback emails go. Change this when the TagAi domain has a mailbox. */
import { CONTACT_EMAIL as FEEDBACK_EMAIL } from '@/lib/contact';

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return <Section title={title} hint={hint}><Plate>{children}</Plate></Section>;
}

function Block({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3.5">
      <p className="text-[1.05rem] font-bold leading-tight">{label}</p>
      {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

function ToggleRow({ label, hint, info, k }: { label: string; hint?: string; info?: InfoKey; k: 'vibration' | 'sounds' | 'keepAwake' | 'swipe' | 'confirmTrash' | 'leftHanded' | 'highContrast' | 'nonDrinkingDefault' | 'testPurchases' }) {
  const v = useSettingsStore((s) => s[k]);
  const set = useSettingsStore((s) => s.set);
  return <ListRow label={label} hint={hint} right={<>{info && <InfoTip k={info} />}<Toggle checked={v} onChange={(x) => set(k, x)} label={label} /></>} />;
}

export default function SettingsPage() {
  const router = useRouter();
  const s = useSettingsStore();
  const signOut = useProfileStore((p) => p.signOut);
  const status = useAccountStore((a) => a.status);
  const hasAccount = status === 'signedIn' || status === 'offline';
  const trashedCount = useProfileStore((p) => p.trashedCardIds.length);
  const [rule, setRule] = useState('');
  const [ask, setAsk] = useState<null | 'profile' | 'delete'>(null);
  /** Signing out and deleting both need the server, or the phone and the account would disagree. */
  const needNet = (then: () => void) => () => { if (status === 'offline') toast('No connection. Try again later.', { tone: 'warn' }); else then(); };
  const [sheet, setSheet] = useState<null | 'topics' | 'rules' | 'install'>(null);
  const install = useInstall();
  const canInstall = install.way !== 'installed' && install.way !== 'none';

  return (
    <Screen title="Settings" back="/me">
      <Group title="Game defaults" hint="Used every time you start a game.">
        <ListRow label="Topics to skip" hint="Left out of every game you start." value={s.skipTopics.length ? `${s.skipTopics.length} skipped` : 'None'} onClick={() => setSheet('topics')} />
        <ToggleRow k="nonDrinkingDefault" label="Non-drinking by default" hint="Every drink becomes a dare." info="nondrink" />
        <ListRow label="My custom rules" hint={`Up to ${MAX_CUSTOM_RULES}. Shown in the pause menu.`} value={s.customRules.length} onClick={() => setSheet('rules')} />
      </Group>

      <Group title="Playing">
        <ToggleRow k="vibration" label="Vibration" hint="Android only." />
        <ToggleRow k="sounds" label="Sounds" hint="Opening animation only." />
        {s.sounds && (
          <Block label="Volume">
            <input type="range" min={0} max={1} step={0.1} value={s.volume} onChange={(e) => s.set('volume', Number(e.target.value))} aria-label="Volume" className="h-tap w-full accent-[rgb(var(--accent))]" />
          </Block>
        )}
        <ToggleRow k="keepAwake" label="Keep screen awake" hint="The screen stays on during a game." />
        <ToggleRow k="swipe" label="Swipe gestures" hint="Off means buttons only." />
        <Block label="Undo time" hint="How long Undo stays on screen.">
          <SegmentedControl<'3' | '5' | '8'> label="Undo time" value={String(s.undoSeconds) as '3' | '5' | '8'} onChange={(v) => s.set('undoSeconds', Number(v) as 3 | 5 | 8)} options={[{ id: '3', label: '3 s' }, { id: '5', label: '5 s' }, { id: '8', label: '8 s' }]} />
        </Block>
        <ToggleRow k="confirmTrash" label="Confirm before trashing" hint="Ask before trashing a card." />
        <ToggleRow k="leftHanded" label="Left-handed layout" hint="Flips the button order." />
      </Group>

      <Group title="Display and access">
        <Block label="Card text size">
          <SegmentedControl<TextSize> label="Card text size" value={s.textSize} onChange={(v) => s.set('textSize', v)} options={[{ id: 'normal', label: 'Normal' }, { id: 'large', label: 'Large' }, { id: 'xlarge', label: 'Extra large' }]} />
        </Block>
        <Block label="Motion" hint="System follows your phone.">
          <SegmentedControl<MotionPref> label="Motion" value={s.motion} onChange={(v) => s.set('motion', v)} options={[{ id: 'system', label: 'System' }, { id: 'reduce', label: 'Reduced' }, { id: 'full', label: 'Full' }]} />
        </Block>
        <ToggleRow k="highContrast" label="High contrast" hint="Stronger borders and clearer text." />
      </Group>

      <Group title="Your cards and account">
        <ListRow icon="trash" tone="orange" label="Trashed cards" hint="Bring cards back here." value={trashedCount} href="/me/settings/trashed" />
        <ListRow label={hasAccount ? 'Sign out' : 'Reset profile'} hint={hasAccount ? 'Your coins and cards stay in your account.' : 'Removes your name and coins from this phone.'} danger={!hasAccount} onClick={needNet(() => setAsk('profile'))} />
        {hasAccount && <ListRow label="Delete account" hint="Removes your account and coins for good." danger onClick={needNet(() => setAsk('delete'))} />}
      </Group>

      <Group title="About">
        {canInstall && <ListRow label="Install TagAi" hint="Adds the icon to your phone." onClick={() => { if (install.ready) void installNow(); else setSheet('install'); }} />}
        <ListRow label="Terms" href="/legal/terms" />
        <ListRow label="Privacy" href="/legal/privacy" />
        <ListRow label="Send feedback" hint="Opens your mail app." onClick={() => { window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=TagAi%20feedback`; }} />
        <ListRow label="Version" value={`0.1 (${BUILD})`} />
      </Group>


      <InstallWindow {...install} open={sheet === 'install'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'topics'} onClose={() => setSheet(null)} title="Topics to skip">
        <p className="mb-3 flex items-center text-base text-muted">Left out of every game you start.<InfoTip k="topics" /></p>
        <TopicPicker value={s.skipTopics} onChange={(t) => s.set('skipTopics', t)} />
      </Sheet>
      <Sheet open={sheet === 'rules'} onClose={() => setSheet(null)} title="My custom rules">
        <ul>
            {s.customRules.map((r) => (
              <li key={r} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-lg">{r}</span>
                <button onClick={() => s.removeRule(r)} className="h-tap px-2 text-base font-extrabold text-danger">Remove</button>
              </li>
            ))}
          </ul>
          {s.customRules.length < MAX_CUSTOM_RULES && (
            <form className="mt-2 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (s.addRule(rule)) setRule(''); }}>
              <div className="min-w-0 flex-1"><TextField label="New rule" value={rule} maxLength={60} onChange={(e) => setRule(e.target.value)} /></div>
              <Button type="submit" variant="secondary" disabled={!rule.trim()}>Add</Button>
            </form>
          )}
      </Sheet>

      <ConfirmSheet open={ask === 'profile'} title={hasAccount ? 'Sign out?' : 'Reset your profile?'} body={hasAccount ? 'Your coins and liked cards stay in your account.' : 'Your name, coins, liked and trashed cards on this phone are removed.'} confirmLabel={hasAccount ? 'Sign out' : 'Reset profile'} danger onConfirm={() => { if (hasAccount) { void signOutServer().then(() => router.replace('/welcome')); return; } useWalletStore.getState().clear(); signOut(); router.replace('/welcome'); }} onClose={() => setAsk(null)} />
      <DeleteAccount open={ask === 'delete'} onClose={() => setAsk(null)} />
    </Screen>
  );
}
