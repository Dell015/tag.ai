'use client';
import { useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DeckPile } from '@/components/setup/DeckPile';
import { DeckStrip } from '@/components/setup/DeckStrip';
import { Avatar, Button, Icon, Screen, Sheet, Splash, toast } from '@/components/ui';
import { useRoom } from '@/hooks/use-room';
import { useRequireProfile } from '@/lib/use-profile';
import { startGameOnline } from '@/lib/data/game-sync';
import { rooms, type RoomConfig } from '@/lib/data/rooms';
import { MIN_OWN_CARDS, enoughPlayers, startGame } from '@/lib/data/start-game';
import { availableSources } from '@/lib/data/game-source';
import { picksPool } from '@/lib/data/game-pool';
import { DECK_BY_ID, FREE_CARDS, PLAYABLE_DECKS, deckPool, deckPrice, isPlayable, deckItemId, ownsDeck, type DeckId } from '@/lib/game/decks';
import { useProfileStore } from '@/stores/profile-store';
import { useShopStore } from '@/stores/shop-store';
import { buildLibrary } from '@/lib/data/start-game';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

/**
 * Setup is one page (D96): pick the decks, choose non-drinking or not, start. Players and seats are set in the
 * lobby, topics to skip live in each player's Settings, and there is no pot: decks you own play in full, the rest
 * give their free starter cards (D95). The decks are colour strips that slide out when picked; explanations sit
 * behind the i button, and unlocking happens in a sheet here (D98).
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
  const [info, setInfo] = useState(false);
  const [unlock, setUnlock] = useState<DeckId | null>(null);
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
    if (id !== 'chaos') haptic('tap');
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
  const picked = picks.decks.filter((x) => x !== 'chaos').length + picks.sources.length;
  const everything = picks.decks.includes('chaos');
  const footer = isHost ? (
    <>
      <div className="mb-3 flex min-h-tap items-center justify-between gap-3">
        <span className="text-base font-semibold text-muted" aria-live="polite">{poolSize > 0 ? `${poolSize} cards` : 'No decks picked'}</span>
        <button onClick={() => { haptic('tap'); set({ nonDrinkingMode: !cfg.nonDrinkingMode }); }} role="switch" aria-checked={cfg.nonDrinkingMode}
          className={cn('flex min-h-tap shrink-0 items-center gap-2 rounded-xl border-2 px-3 text-base font-extrabold transition-colors', cfg.nonDrinkingMode ? 'border-ok bg-ok/15' : 'border-line')}>
          Non-drinking
          <span aria-hidden className={cn('h-6 w-10 rounded-full p-0.5 transition-colors', cfg.nonDrinkingMode ? 'bg-ok' : 'bg-raised')}>
            <span className={cn('block h-5 w-5 rounded-full bg-text transition-transform', cfg.nonDrinkingMode && 'translate-x-4')} />
          </span>
        </button>
      </div>
      <Button size="lg" full disabled={busy || blocked !== null} onClick={() => void start()}>{blocked ?? (everything ? 'Start with everything' : `Start with ${picked} deck${picked === 1 ? '' : 's'}`)}</Button>
    </>
  ) : (
    <p className="pb-2 text-center text-lg text-muted">Waiting for the host to start.</p>
  );

  const buyDeck = () => {
    if (!unlock) return;
    const name = DECK_BY_ID[unlock].name;
    const r = useShopStore.getState().buy(deckItemId(unlock));
    if (r === 'ok') {
      toast(`${name} is unlocked`, { tone: 'ok' });
      if (!picks.decks.includes(unlock)) toggleDeck(unlock);
    } else if (r !== 'owned') toast(r === 'short' ? 'Not enough coins' : 'Could not unlock this deck.', { tone: 'warn' });
    setUnlock(null);
  };

  if (!isHost) {
    return (
      <Screen back={`/game/${code}`} title="Getting ready" footer={footer}>
        <p className="text-lg text-muted">The host is picking the decks.</p>
        <p className="mt-4 text-xl font-bold">{picks.decks.includes('chaos') ? 'Shuffle everything' : [...picks.decks.map((id) => DECK_BY_ID[id]?.name ?? id), ...picks.sources.map((s) => s.name)].join(', ') || 'No decks yet'}</p>
        {cfg.nonDrinkingMode && <p className="mt-6 rounded-xl border-2 border-ok bg-ok/15 p-4 text-lg font-bold">Non-drinking mode is on. Drinks become dares.</p>}
        <p className="mt-6 text-base text-muted">Topics you do not want to talk about are left out for everyone. Set them in <Link href="/me/settings" className="font-bold text-accent underline underline-offset-4">Settings</Link>.</p>
      </Screen>
    );
  }

  const lockedSize = unlock ? sizes[unlock] ?? 0 : 0;
  const price = unlock ? deckPrice(unlock) : 0;
  return (
    <Screen back={`/game/${code}`} title="Pick decks" footer={footer}
      action={<button onClick={() => setInfo(true)} aria-label="How decks work" className="inline-flex h-tap w-tap shrink-0 items-center justify-center rounded-xl text-muted active:bg-raised"><Icon name="info" /></button>}>
      <div className="pr-1 pt-2">
        <DeckPile merged={everything} strips={[
          { key: 'chaos', node: <DeckStrip deck="chaos" name="Shuffle everything" on={everything} still onToggle={() => { if (!everything) haptic('success'); toggleDeck('chaos'); }} /> },
          ...allDecks.map((id) => {
            const mine = ownsDeck(owned, id);
            const size = sizes[id] ?? 0;
            return { key: id, node: (
              <DeckStrip deck={id} name={DECK_BY_ID[id].name} on={picks.decks.includes(id)} inPile={everything} onToggle={() => toggleDeck(id)}
                tag={mine ? `All ${size}` : `${Math.min(FREE_CARDS, size)} free`} onUnlock={mine ? undefined : () => setUnlock(id)} />
            ) };
          }),
        ]} />
        {everything && <p className="mt-3 text-center text-base text-muted">Tap the pile to split it again.</p>}
      </div>

      <div className="mt-7 space-y-7">
        {sources.length > 0 && (
          <section>
            <h2 className="mb-3 text-3xl">Your cards</h2>
            <ul className="space-y-2 pr-1">
              {sources.map((x) => (
                <li key={`${x.kind}-${x.id}`}>
                  <DeckStrip name={x.name} tag={`${x.count}`} onToggle={() => toggleSource(x)}
                    on={picks.sources.some((p) => p.kind === x.kind && p.id === x.id)} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {online && accountPlayers.length > 1 && (
          <section aria-label="Which phone runs the game">
            <h3 className="text-3xl">Which phone runs the game?</h3>
            <p className="mb-3 mt-1 text-base text-muted">Cards show there. Everyone else can watch live.</p>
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
      </div>

      <Sheet open={info} onClose={() => setInfo(false)} title="How decks work">
        <ul className="space-y-4 pb-4 text-lg">
          <li><b>Free cards.</b> <span className="text-muted">Every deck gives {FREE_CARDS} free cards. Tap the lock to unlock the rest for good.</span></li>
          <li><b>Shuffle everything.</b> <span className="text-muted">Mixes every card you can play.</span></li>
          <li><b>No repeats.</b> <span className="text-muted">Cards come in random order, once each.</span></li>
          <li><b>Non-drinking.</b> <span className="text-muted">Every drink becomes a dare the group picks.</span></li>
          <li><b>Your cards.</b> <span className="text-muted">Liked cards and <Link href="/stacks" className="font-bold text-accent underline underline-offset-4">decks you make</Link> show up here too.</span></li>
          <li><b>Topics to skip.</b> <span className="text-muted">Set them in <Link href="/me/settings" className="font-bold text-accent underline underline-offset-4">Settings</Link>.</span></li>
        </ul>
      </Sheet>

      <Sheet open={!!unlock} onClose={() => setUnlock(null)} title={unlock ? `Unlock ${DECK_BY_ID[unlock].name}?` : undefined}>
        {unlock && (
          <>
            <p className="-mt-2 text-lg text-muted">{DECK_BY_ID[unlock].blurb}. All {lockedSize} cards, yours for good.</p>
            <p className="mt-3 text-lg font-bold">You have {profile.coins} coins.</p>
            <div className="mt-5 space-y-3 pb-2">
              {profile.coins >= price
                ? <Button size="lg" full onClick={buyDeck}>Unlock for {price} coins</Button>
                : <Link href="/shop?tab=coins" className="block"><Button size="lg" full>Get coins, it costs {price}</Button></Link>}
              <Button full variant="secondary" onClick={() => setUnlock(null)}>Keep the {Math.min(FREE_CARDS, lockedSize)} free cards</Button>
            </div>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
