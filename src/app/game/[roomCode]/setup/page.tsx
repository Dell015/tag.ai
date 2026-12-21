'use client';
import { useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DeckArt } from '@/components/ui/DeckArt';
import { Avatar, Button, Icon, Screen, Splash, toast } from '@/components/ui';
import { useRoom } from '@/hooks/use-room';
import { useRequireProfile } from '@/lib/use-profile';
import { startGameOnline } from '@/lib/data/game-sync';
import { rooms, type RoomConfig } from '@/lib/data/rooms';
import { MIN_OWN_CARDS, enoughPlayers, startGame } from '@/lib/data/start-game';
import { availableSources } from '@/lib/data/game-source';
import { picksPool } from '@/lib/data/game-pool';
import { DECK_GROUPS, DECK_BY_ID, FREE_CARDS, PLAYABLE_DECKS, deckPool, deckPrice, isPlayable, ownsDeck, type DeckId } from '@/lib/game/decks';
import { formatDuration } from '@/lib/game/setup-options';
import { useProfileStore } from '@/stores/profile-store';
import { useShopStore } from '@/stores/shop-store';
import { buildLibrary } from '@/lib/data/start-game';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

/**
 * Setup is one page (D96): pick the decks, choose non-drinking or not, start. Players and seats are set in the
 * lobby, topics to skip live in each player's Settings, and there is no pot: decks you own play in full, the rest
 * give their free starter cards (D95).
 */
export default function SetupPage() {
  const params = useParams<{ roomCode: string }>();
  const code = params.roomCode.toUpperCase();
  const router = useRouter();
  const { ready, profile } = useRequireProfile(`/game/${code}/setup`);
  const { status, room } = useRoom(code);
  const trashed = useProfileStore((s) => s.trashedCardIds);
  const owned = useShopStore((s) => s.owned);
  const starting = useRef(false);
  const [busy, setBusy] = useState(false);
  /** Online: the account whose phone runs the game. Defaults to the host. */
  const [phone, setPhone] = useState('');
  const library = useMemo(() => buildLibrary(), []);
  const sizes = useMemo(() => Object.fromEntries(PLAYABLE_DECKS.map((d) => [d.id, deckPool(d, library).length])) as Record<DeckId, number>, [library]);

  if (!ready || !profile || status === 'loading') return <Splash />;
  if (status === 'missing' || !room) { router.replace('/'); return <Splash />; }
  if (room.status === 'active' && !starting.current) { router.replace(`/game/${code}`); return <Splash />; }

  const isHost = room.hostId === profile.id;
  const online = !!room.online;
  const cfg = room.config;
  const set = (patch: Partial<RoomConfig>) => rooms.update(code, (r) => ({ ...r, config: { ...r.config, ...patch } }));
  const accountPlayers = room.players.filter((p) => !p.isGuest);
  const phoneId = accountPlayers.some((p) => p.userId === phone) ? phone : profile.id;

  // Retired decks (Icebreaker, Family) drop out of rooms saved before they were retired.
  const picks = cfg.picks ? { ...cfg.picks, decks: cfg.picks.decks.filter(isPlayable) } : { decks: [] as DeckId[], sources: [] };
  const sources = availableSources();
  const pool = picksPool(picks, library, owned);
  const poolSize = pool.length;
  const setPicks = (next: typeof picks) => set({ picks: next, potStyle: 'solo', source: undefined, basket: {}, playerBaskets: {} });
  const allDecks = PLAYABLE_DECKS.filter((d) => d.id !== 'chaos').map((d) => d.id);
  const toggleDeck = (id: DeckId) => {
    haptic('tap');
    // Shuffle everything ticks every deck (and unticks them all); changing one deck afterwards drops it again.
    if (id === 'chaos') { setPicks({ ...picks, decks: picks.decks.includes('chaos') ? picks.decks.filter((x) => x !== 'chaos' && !allDecks.includes(x)) : ['chaos', ...allDecks] }); return; }
    const on = picks.decks.includes(id);
    setPicks({ ...picks, decks: (on ? picks.decks.filter((x) => x !== id) : [...picks.decks, id]).filter((x) => x !== 'chaos') });
  };
  const toggleSource = (x: (typeof sources)[number]) => {
    haptic('tap');
    const on = picks.sources.some((p) => p.kind === x.kind && p.id === x.id);
    setPicks({ ...picks, sources: on ? picks.sources.filter((p) => !(p.kind === x.kind && p.id === x.id)) : [...picks.sources, { kind: x.kind, id: x.id, name: x.name }] });
  };

  const start = async () => {
    starting.current = true;
    if (online) {
      setBusy(true);
      const res = await startGameOnline(room, trashed, phoneId);
      setBusy(false);
      if (!res.ok) { starting.current = false; toast(res.error, { tone: 'warn' }); return; }
      // The host phone plays unless the host handed the game to someone else.
      router.push(phoneId === profile.id ? `/game/${code}/play` : `/game/${code}`);
      return;
    }
    if (startGame(room, trashed)) router.push(`/game/${code}/play`); else starting.current = false;
  };

  const blocked = !enoughPlayers(room) ? 'Add at least 2 players' : poolSize === 0 ? 'Pick a deck' : poolSize < MIN_OWN_CARDS ? `Pick at least ${MIN_OWN_CARDS} cards` : null;
  const footer = isHost ? (
    <Button size="lg" full disabled={busy || blocked !== null} onClick={() => void start()}>{blocked ?? `Start: ${poolSize} cards, no repeats`}</Button>
  ) : (
    <p className="pb-2 text-center text-lg text-muted">Waiting for the host to start.</p>
  );

  const nonDrinking = (
    <button onClick={() => isHost && set({ nonDrinkingMode: !cfg.nonDrinkingMode })} role="switch" aria-checked={cfg.nonDrinkingMode} disabled={!isHost}
      className={cn('flex w-full items-center justify-between gap-4 rounded-xl border-2 p-4 text-left transition-colors', cfg.nonDrinkingMode ? 'border-ok bg-ok/15' : 'border-line')}>
      <span>
        <span className="block text-2xl font-extrabold">Non-drinking mode</span>
        <span className="mt-1 block text-base text-muted">{cfg.nonDrinkingMode ? 'On. Every drink on a card becomes a dare, and refusing a card costs a truth or a dare. Nobody drinks.' : 'Off. Turn it on and every drink on a card becomes a dare the group picks.'}</span>
      </span>
      <span className={cn('h-8 w-14 shrink-0 rounded-full p-1 transition-colors', cfg.nonDrinkingMode ? 'bg-ok' : 'bg-raised')}>
        <span className={cn('block h-6 w-6 rounded-full bg-text transition-transform', cfg.nonDrinkingMode && 'translate-x-6')} />
      </span>
    </button>
  );

  if (!isHost) {
    return (
      <Screen back={`/game/${code}`} title="Getting ready" footer={footer}>
        <p className="text-lg text-muted">The host is picking the decks.</p>
        <p className="mt-4 text-xl font-bold">{picks.decks.includes('chaos') ? 'Shuffle everything' : [...picks.decks.map((id) => DECK_BY_ID[id]?.name ?? id), ...picks.sources.map((s) => s.name)].join(', ') || 'No decks yet'}</p>
        <div className="mt-6">{nonDrinking}</div>
        <p className="mt-6 text-base text-muted">Topics you do not want to talk about are left out for everyone. Set them in <Link href="/me/settings" className="font-bold text-accent underline underline-offset-4">Settings</Link>.</p>
      </Screen>
    );
  }

  return (
    <Screen back={`/game/${code}`} title="Pick your decks" footer={footer}>
      {nonDrinking}

      <p className="mb-5 mt-6 text-base text-muted">
        Tick the decks you want. Every card shows once, in random order{poolSize > 0 ? `, about ${formatDuration(poolSize)}` : ''}. Decks you have not unlocked give {FREE_CARDS} free cards.
      </p>

      <div className="space-y-7">
        {DECK_GROUPS.map((g) => (
          <section key={g.label}>
            <h3 className="text-3xl">{g.label}</h3>
            <p className="mb-1 mt-1 text-base text-muted">{g.hint}</p>
            <ul>
              {g.ids.map((id) => {
                const d = DECK_BY_ID[id];
                const on = picks.decks.includes(id);
                const mine = ownsDeck(owned, id);
                const size = id === 'chaos' ? picksPool({ decks: ['chaos', ...allDecks], sources: [] }, library, owned).length : sizes[id] ?? 0;
                return (
                  <li key={id} className="border-b-2 border-line/60 py-3">
                    <button disabled={!d.ready} role="checkbox" aria-checked={on} onClick={() => toggleDeck(id)}
                      className={cn('flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors', on ? 'border-accent bg-accent/10' : 'border-line', !d.ready && 'opacity-50')}>
                      <span aria-hidden data-deck={id} style={{ transform: `rotate(${(id.length % 3 - 1) * 4}deg)` }} className="mt-0.5 flex h-[3.4rem] w-11 shrink-0 items-center justify-center rounded-md border-[3px] border-[#0c0a08] bg-accent text-onaccent"><DeckArt id={id} size={34} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="sign block text-[1.15rem] leading-tight">{d.name}</span>
                        <span className="block text-base text-muted">{d.blurb}</span>
                        <span className="mt-1 block text-base font-semibold text-muted">
                          {id === 'chaos' ? `${size} cards from what you can play` : mine ? `All ${size} cards` : `${Math.min(FREE_CARDS, size)} of ${size} cards free`}
                        </span>
                      </span>
                      <span aria-hidden className={cn('mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-accent bg-accent text-onaccent' : 'border-line')}>{on && <Icon name="check" size={16} />}</span>
                    </button>
                    {!mine && (
                      <Link href="/shop?tab=decks" className="ml-14 mt-1 inline-flex min-h-tap items-center gap-1 text-base font-extrabold text-accent">
                        <Icon name="coin" size={16} />Unlock all {size} for {deckPrice(id)} coins
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section>
          <h3 className="text-3xl">Your cards</h3>
          <p className="mb-1 mt-1 text-base text-muted">Your own decks, liked cards and packs you own.</p>
          {sources.length === 0 ? (
            <p className="mt-3 rounded-xl border-2 border-dashed border-line p-4 text-base text-muted">Tap Like on a card during a game, or make a deck of your own in <Link href="/stacks" className="font-bold text-accent underline underline-offset-4">Decks</Link>, and it shows up here.</p>
          ) : (
            <ul>
              {sources.map((x) => {
                const on = picks.sources.some((p) => p.kind === x.kind && p.id === x.id);
                return (
                  <li key={`${x.kind}-${x.id}`} className="border-b-2 border-line/60 py-3">
                    <button role="checkbox" aria-checked={on} onClick={() => toggleSource(x)}
                      className={cn('flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition-colors', on ? 'border-accent bg-accent/10' : 'border-line')}>
                      <span className="min-w-0 flex-1">
                        <span className="sign block text-[1.15rem] leading-tight">{x.name}</span>
                        <span className="block text-base font-semibold text-muted">{x.count} cards{x.kind === 'pack' ? ', shop pack' : x.kind === 'stack' ? ', your deck' : ''}</span>
                      </span>
                      <span aria-hidden className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-accent bg-accent text-onaccent' : 'border-line')}>{on && <Icon name="check" size={16} />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {online && accountPlayers.length > 1 && (
          <section aria-label="Which phone runs the game">
            <h3 className="text-3xl">Which phone runs the game?</h3>
            <p className="mb-3 mt-1 text-base text-muted">Cards show on that phone. The other phones can watch live. You can pass the game on later from the pause menu.</p>
            <div className="grid grid-cols-3 gap-3">
              {accountPlayers.map((p) => (
                <button key={p.userId} onClick={() => { haptic('tap'); setPhone(p.userId); }} aria-pressed={p.userId === phoneId}
                  className={cn('flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-colors active:scale-95', p.userId === phoneId ? 'border-accent bg-accent/15' : 'border-line')}>
                  <Avatar value={p.avatarUrl} name={p.displayName} size={56} />
                  <span className="w-full truncate text-center text-base font-bold">{p.userId === profile.id ? 'This phone' : p.displayName}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="text-base text-muted">Topics you do not want to talk about are left out of every game. Set them in <Link href="/me/settings" className="font-bold text-accent underline underline-offset-4">Settings</Link>.</p>
      </div>
    </Screen>
  );
}
