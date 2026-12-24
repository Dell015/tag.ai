'use client';
import { ADULT_TOPIC } from '@/lib/adult';
import { useSettingsStore } from '@/stores/settings-store';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { generateRoomCode } from '@/lib/validators';
import { usePrefetch } from '@/lib/use-prefetch';
import { Dealt, Icon } from '@/components/ui';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { useProfileStore } from '@/stores/profile-store';
import { rooms } from '@/lib/data/rooms';
import { LAST_ROOM_KEY } from '@/lib/data/start-game';
import { useGameStore } from '@/stores/game-store';
import { useEffect, useState } from 'react';
import { ROOMS_ON } from '@/lib/features';

const TIPS = [
  "Your friends don't need the app.",
  'Skipping a card is always free.',
  'Every deck has 30 free cards to try.',
  'Not drinking? Swap every drink for a dare.',
];

export default function HomePage() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile)!;
  const phase = useGameStore((s) => s.sessionPhase);
  const [resume, setResume] = useState<string | null>(null);
  useEffect(() => {
    try {
      const code = window.localStorage.getItem(LAST_ROOM_KEY);
      const room = code ? rooms.get(code) : null;
      setResume(code && room && room.hostId === profile.id && room.status === 'active' && phase === 'play' ? code : null);
    } catch { setResume(null); }
  }, [phase, profile.id]);


  const [tip, setTip] = useState<string | null>(null);
  const [coach, setCoach] = useState(false);
  useEffect(() => {
    setTip(TIPS[Math.floor(Math.random() * TIPS.length)]);
    try { setCoach(!window.localStorage.getItem('tagai-games-finished')); } catch { /* ignore */ }
  }, []);

  // The lobby of the next game is loaded ahead, which needs its code before the tap.
  const [nextCode] = useState(generateRoomCode);
  usePrefetch(`/game/${nextCode}`, resume && `/game/${resume}/play`);

  const host = () => {
    const room = rooms.create({ id: profile.id, name: profile.username, avatar: profile.avatar }, nextCode);
    const d = useSettingsStore.getState();
    rooms.update(room.code, (r) => ({
      ...r,
      config: {
        ...r.config,
        comfortFilters: d.skipTopics.filter((t) => t !== ADULT_TOPIC),
        drinkRuleTemplate: d.defaultDrinkRule,
        nonDrinkingMode: d.nonDrinkingDefault,
        customDrinkRules: d.customRules,
      },
    }));
    router.push(`/game/${room.code}`);
  };

  const cardNo = useGameStore((s) => s.currentCardIndex + 1);
  const cardTotal = useGameStore((s) => s.cardCountTarget);

  const rows: { key: string; title: string; sub: string; hot?: boolean; href?: string; onClick?: () => void }[] = [
    ...(resume ? [{ key: 'resume', title: 'Resume', sub: `Card ${cardNo} of ${cardTotal}`, hot: true, href: `/game/${resume}/play` }] : []),
    { key: 'game', title: 'Start a game', sub: 'Truths, dares and votes on one phone.', onClick: host },
    ...(ROOMS_ON ? [{ key: 'join', title: 'Join a room', sub: 'Got a code or a QR from a friend?', href: '/join' }] : []),
  ];

  return (
    <main className="mx-auto flex overflow-x-clip min-h-[calc(100dvh-9.5rem-max(env(safe-area-inset-top),12px)-max(env(safe-area-inset-bottom),14px))] max-w-md flex-col px-4 pb-3 safe-top lg:grid lg:min-h-dvh lg:max-w-5xl lg:grid-cols-2 lg:content-center lg:gap-x-16 lg:px-10">
      <section className="mt-2 lg:col-start-1 lg:row-start-1 lg:self-end">
        <p className="text-lg text-muted">Kumusta, {profile.username}.</p>
        <h1 className="mt-3 text-[3.4rem] leading-[0.9] lg:text-[5rem]">Who&apos;s drinking<br />tonight?</h1>
      </section>

      <div className="flex flex-1 items-center justify-center overflow-x-clip py-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:scale-110">
        <Dealt className="scale-[0.65] min-[360px]:scale-[0.74] min-[390px]:scale-[0.8] sm:scale-[0.88] lg:scale-[0.72] xl:scale-[0.93] [@media(max-height:700px)]:-my-8" />
      </div>

      <section aria-label="Choose a game" className="space-y-3 pb-2 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:self-start">
        {rows.map((r, i) => {
          const mode = r.key === 'join' ? 'lovers' : 'barkada';
          const inner = (
            <>
              <span className="min-w-0 flex-1">
                <span className="sign block text-[1.3rem]">{r.title}</span>
                <span className="mt-1.5 block text-sm font-bold opacity-80">{r.sub}</span>
              </span>
              <Icon name="chevron" size={26} />
            </>
          );
          const cls = cn('flex min-h-[5.25rem] w-full items-center gap-3 rounded-2xl border-b-4 border-black/35 px-4 py-3 text-left transition-transform active:translate-y-[3px] active:border-b-[1px]', r.hot ? 'bg-text text-bg' : 'bg-accent text-onaccent');
          return (
            <div key={r.key} data-mode={mode} className="rise" style={{ '--d': `${i * 50}ms` } as React.CSSProperties}>
              {r.href ? <Link href={r.href} className={cls}>{inner}</Link> : <button onClick={() => { haptic('tap'); r.onClick?.(); }} className={cls}>{inner}</button>}
            </div>
          );
        })}
        {!coach && tip && <Link href="/help" className="block pt-1 text-center text-sm text-muted">{tip}</Link>}
      </section>
    </main>
  );
}
