'use client';
import { useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DeckPile } from '@/components/setup/DeckPile';
import { DeckStrip } from '@/components/setup/DeckStrip';
import { Avatar, Button, Icon, InfoTip, SegmentedControl, Screen, Sheet, Splash, toast } from '@/components/ui';
import { usePrefetch } from '@/lib/use-prefetch';
import { useRoom } from '@/hooks/use-room';
import { useRequireProfile } from '@/lib/use-profile';
import { startGameOnline } from '@/lib/data/game-sync';
import { rooms, skipTopics, type RoomConfig } from '@/lib/data/rooms';
import { MIN_OWN_CARDS, enoughPlayers, gameCards, startGame, tableCards } from '@/lib/data/start-game';
import { availableSources } from '@/lib/data/game-source';
import { picksPool } from '@/lib/data/game-pool';
import { DECK_BY_ID, FREE_CARDS, deckPool, deckPrice, decksFor, isPlayable, deckItemId, newCards, ownsDeck, type DeckId } from '@/lib/game/decks';
import { useProfileStore } from '@/stores/profile-store';
import { useShopStore } from '@/stores/shop-store';
import { useGameStore } from '@/stores/game-store';
import { useSettingsStore, type GameLength } from '@/stores/settings-store';
import { countGame } from '@/lib/supabase/progress';
import { useLibrary } from '@/lib/use-library';
import { TopicPicker } from '@/components/TopicPicker';
import { topicLabel } from '@/lib/game/comfort-filters';
import { WILD_GAP } from '@/lib/game/card-queue-builder';
import { ROOMS_ON } from '@/lib/features';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

/**
 * Setup is one page (D96): pick the decks, choose non-drinking or not, start. Players and seats are set in the
 * lobby, topics to skip start from the host's Settings and the table can change them here (D100). Decks you own play in full, the rest
 * give their free starter cards (D95). The decks are colour strips that slide out when picked; explanations sit
 * behind the i button, and unlocking happens in a sheet here (D98).
 */
export default function SetupPage() {
  const params = useParams<{ roomCode: string }>();
  const code = params.roomCode.toUpperCase();
  const router = useRouter();
  const { ready, profile } = useRequireProfile(`/game/${code}/setup`);
  const { status, room } = useRoom(code);
  usePrefetch(`/game/${code}/play`, `/game/${code}`);
  const trashed = useProfileStore((s) => s.trashedCardIds);
  const owned = useShopStore((s) => s.owned);
  const length = useSettingsStore((s) => s.gameLength);
  const setSetting = useSettingsStore((s) => s.set);
  const starting = useRef(false);
  const [busy, setBusy] = useState(false);
  /** Online: the account whose phone runs the game. Defaults to the host. */
  const [phone, setPhone] = useState('');
  const [info, setInfo] = useState(false);
  const [topics, setTopics] = useState(false);
  const [unlock, setUnlock] = useState<DeckId | null>(null);
  const library = useLibrary();
  const decks = useMemo(() => decksFor(library), [library]);
  const sizes = useMemo(() => Object.fromEntries(decks.map((d) => [d.id, deckPool(d, library).length])) as Record<DeckId, number>, [decks, library]);

  const sources = availableSources();
  const saved = room?.config.picks;
  // Retired decks (Icebreaker, Family) drop out of rooms saved before they were retired.
  const picks = saved ? { ...saved, decks: saved.decks.filter((id) => isPlayable(id) && decks.some((d) => d.id === id)), sources: saved.sources.filter((p) => sources.some((x) => x.kind === p.kind && x.id === p.id)) } : { decks: [] as DeckId[], sources: [] };
  // Going through every card is only needed when the picks change, not on every tap on this page.
  const poolKey = JSON.stringify([picks, sources.map((x) => x.count)]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the picks and own cards
  const pool = useMemo(() => picksPool(picks, library, owned), [poolKey, library, owned]);

  if (!ready || !profile || status === 'loading') return <Splash />;
  if (status === 'missing' || !room || (room.online && !ROOMS_ON)) { router.replace('/'); return <Splash />; }
  if (room.status === 'active' && !starting.current) { router.replace(`/game/${code}`); return <Splash />; }

  const isHost = room.hostId === profile.id;
  const online = ROOMS_ON && !!room.online;
  const cfg = room.config;
  const set = (patch: Partial<RoomConfig>) => rooms.update(code, (r) => ({ ...r, config: { ...r.config, ...patch } }));
  const accountPlayers = room.players.filter((p) => !p.isGuest);
  const phoneId = accountPlayers.some((p) => p.userId === phone) ? phone : profile.id;

  const skips = skipTopics(room);
  const poolSize = tableCards(pool, room, trashed);
  const setPicks = (next: typeof picks) => set({ picks: next, potStyle: 'solo', source: undefined, basket: {}, playerBaskets: {} });
  const allDecks = decks.filter((d) => d.id !== 'chaos').map((d) => d.id);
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
    const before = useGameStore.getState();
    const left = before.sessionPhase === 'play' && before.cardQueue.length > 0 && !before.extended ? before.cardsPlayed : null;
    if (!startGame(room, trashed)) { starting.current = false; return; }
    // Starting a new game means the one before was left without a recap.
    void (async () => { if (left !== null) await countGame('quit', left); await countGame('start'); })();
    router.push(`/game/${code}/play`);
  };

  const blocked = !enoughPlayers(room) ? 'Add a player' : poolSize === 0 ? 'Pick a deck' : poolSize < MIN_OWN_CARDS ? 'Pick more cards' : null;
  const picked = picks.decks.filter((x) => x !== 'chaos').length + picks.sources.length;
  const everything = picks.decks.includes('chaos');
  const dealt = gameCards(poolSize, length);
  const count = poolSize === 0 ? 'No decks picked'
    : `${dealt < poolSize ? `${dealt} of ${poolSize}` : poolSize === 1 ? '1' : `All ${poolSize}`} ${poolSize === 1 ? 'card' : 'cards'}${dealt > WILD_GAP * 1.25 ? ', plus wild cards' : ''}`;
  const footer = isHost ? (
    <>
      <p className="-mt-1 mb-2 text-base font-semibold text-muted" aria-live="polite">{count}</p>
      <div className="mb-3 flex min-h-tap items-center justify-between gap-3">
        <div className="min-w-0 max-w-[14rem] flex-1">
          <SegmentedControl<`${GameLength}`> label="Cards in this game" value={`${length}`} onChange={(v) => setSetting('gameLength', v === 'all' ? 'all' : v === '60' ? 60 : 30)}
            options={[{ id: '30', label: '30' }, { id: '60', label: '60' }, { id: 'all', label: 'All' }]} />
        </div>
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
    } else if (r !== 'owned') toast(r === 'short' ? 'Not enough coins' : r === 'offline' ? 'No connection. Try again later.' : 'Could not unlock this deck.', { tone: 'warn' });
    setUnlock(null);
  };

  if (!isHost) {
    return (
      <Screen back={`/game/${code}`} title="Getting ready" footer={footer}>
        <p className="text-lg text-muted">The host is picking the decks.</p>
        <p className="mt-4 text-xl font-bold">{picks.decks.includes('chaos') ? 'Shuffle everything' : [...picks.decks.map((id) => DECK_BY_ID[id]?.name ?? id), ...picks.sources.map((s) => s.name)].join(', ') || 'No decks yet'}</p>
        {cfg.nonDrinkingMode && <p className="mt-6 rounded-xl border-2 border-ok bg-ok/15 p-4 text-lg font-bold">Non-drinking mode is on. Drinks become dares.</p>}
        <p className="mt-6 text-base text-muted">Skipped topics apply to everyone. Set yours in <Link href="/me/settings" className="font-bold text-accent underline underline-offset-4">Settings</Link>.</p>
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
          { key: 'chaos', node: <DeckStrip deck="chaos" name="Shuffle everything" mood={DECK_BY_ID.chaos.mood} note="Every card you can play" on={everything} still onToggle={() => { if (!everything) haptic('success'); toggleDeck('chaos'); }} /> },
          ...allDecks.map((id) => {
            const mine = ownsDeck(owned, id);
            const size = sizes[id] ?? 0;
            return { key: id, node: (
              <DeckStrip deck={id} name={DECK_BY_ID[id].name} mood={DECK_BY_ID[id].mood} on={picks.decks.includes(id)} inPile={everything} onToggle={() => toggleDeck(id)}
                note={mine ? `All ${size} cards` : `${Math.min(FREE_CARDS, size)} free cards`} unlock={mine ? undefined : { price: deckPrice(id), onOpen: () => setUnlock(id) }} />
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
                  <DeckStrip name={x.name} note={`${x.count} ${x.count === 1 ? 'card' : 'cards'}`} onToggle={() => toggleSource(x)}
                    on={picks.sources.some((p) => p.kind === x.kind && p.id === x.id)} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Topics to skip" className="flex items-center gap-1 rounded-xl border-2 border-line pl-3">
          <span className="min-w-0 flex-1 py-2 text-base font-bold">Topics to skip: <span className="text-muted">{skips.length === 0 ? 'None' : skips.length <= 2 ? skips.map(topicLabel).join(', ') : `${skips.length} topics`}</span></span>
          <InfoTip k="topics" className="text-muted" />
          <button onClick={() => { haptic('tap'); setTopics(true); }} className="min-h-tap shrink-0 px-4 text-base font-extrabold text-accent">Choose</button>
        </section>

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

      <Sheet open={topics} onClose={() => setTopics(false)} title="Topics to skip">
        <p className="mb-4 text-base text-muted">For the whole table, this game only.</p>
        <TopicPicker value={cfg.comfortFilters} onChange={(t) => set({ comfortFilters: t, topicsSet: true })} />
        <div className="mt-5 pb-2"><Button size="lg" full onClick={() => setTopics(false)}>Done</Button></div>
      </Sheet>

      <Sheet open={info} onClose={() => setInfo(false)} title="How decks work">
        <ul className="space-y-4 pb-4 text-lg">
          <li><b>Free cards.</b> <span className="text-muted">{FREE_CARDS} in every deck. Tap Unlock all for the rest.</span></li>
          <li><b>Shuffle everything.</b> <span className="text-muted">Mixes every card you can play.</span></li>
          <li><b>30, 60 or all.</b> <span className="text-muted">Cards in this game. Skipped cards don&apos;t count, and you can keep going at the end.</span></li>
          <li><b>No repeats.</b> <span className="text-muted">Cards come in random order, once each.</span></li>
          <li><b>Non-drinking.</b> <span className="text-muted">Every drink becomes a dare.</span></li>
          <li><b>Your cards.</b> <span className="text-muted">Liked cards and <Link href="/stacks" className="font-bold text-accent underline underline-offset-4">decks you make</Link> show up here too.</span></li>
        </ul>
      </Sheet>

      <Sheet open={!!unlock} onClose={() => setUnlock(null)} title={unlock ? `Unlock ${DECK_BY_ID[unlock].name}?` : undefined}>
        {unlock && (
          <>
            <p className="text-lg text-muted">{DECK_BY_ID[unlock].blurb}. All {lockedSize} cards, yours for good.</p>
            <p className="mt-3 text-lg font-bold">{newCards(unlock, library, owned)} of these are new to you.</p>
            <p className="mt-1 text-lg">{price} coins. You have <b>{profile.coins}</b>.</p>
            <div className="mt-5 space-y-3 pb-2">
              {profile.coins >= price
                ? <Button size="lg" full onClick={buyDeck}>Unlock for {price} coins</Button>
                : <Link href={`/shop?tab=coins&game=${code}`} className="block"><Button size="lg" full>Get coins</Button></Link>}
              <Button full variant="secondary" onClick={() => setUnlock(null)}>Not now</Button>
            </div>
          </>
        )}
      </Sheet>
    </Screen>
  );
}
