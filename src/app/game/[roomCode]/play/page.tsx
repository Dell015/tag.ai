'use client';
import { countGame } from '@/lib/supabase/progress';
import { rememberName } from '@/lib/recent-names';
import { checkRewards } from '@/components/AuthSync';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';
import { Avatar, Button, FitName, Icon, Splash, toast } from '@/components/ui';
import { PlayCard } from '@/components/play/PlayCard';
import { PassOverlay } from '@/components/play/PassOverlay';
import { PauseSheet } from '@/components/play/PauseSheet';
import { Recap } from '@/components/play/Recap';
import { useRoom } from '@/hooks/use-room';
import { useRequireProfile } from '@/lib/use-profile';
import { usePrefetch } from '@/lib/use-prefetch';
import { useWakeLock } from '@/hooks/use-wake-lock';
import { moreCards, useGameStore } from '@/stores/game-store';
import { rememberSeen } from '@/lib/seen-cards';
import { useProfileStore } from '@/stores/profile-store';
import { getCurrentPlayer, getNextPlayer } from '@/lib/game/turn-rotation';
import { rooms } from '@/lib/data/rooms';
import { haptic } from '@/lib/haptics';
import { useToastStore } from '@/stores/toast-store';
import { useSettingsStore } from '@/stores/settings-store';
import { ConfirmSheet } from '@/components/ui';
import { ToolsSheet } from '@/components/play/ToolsSheet';
import { roomPlan } from '@/lib/data/start-game';
import { withPlayer } from '@/lib/data/rooms';
import { reportCard } from '@/lib/supabase/moderation';
import { useAccountStore } from '@/stores/account-store';
import { ROOMS_ON } from '@/lib/features';
import { FOCUS_RULES } from '@/lib/game/mid-game';
import { cn } from '@/lib/cn';
import { finishGame, startPublisher, takeOverGame, transferGame } from '@/lib/data/game-sync';
import { fillDrink } from '@/lib/game/card-kinds';
import { WILD_CARD_DEFINITIONS } from '@/lib/game/wild-cards';

export default function PlayPage() {
  const params = useParams<{ roomCode: string }>();
  const code = params.roomCode.toUpperCase();
  const router = useRouter();
  const { ready, profile } = useRequireProfile(`/game/${code}/play`);
  const { status, room } = useRoom(code);
  usePrefetch('/', `/game/${code}/setup`);
  const g = useGameStore();
  const hasSeenHints = useProfileStore((s) => s.hasSeenHints);
  const markHintsSeen = useProfileStore((s) => s.markHintsSeen);
  const saveCard = useProfileStore((s) => s.saveCard);
  const unsaveCard = useProfileStore((s) => s.unsaveCard);
  const liked = useProfileStore((s) => s.savedCardIds);
  const signedIn = useAccountStore((s) => s.status === 'signedIn');
  const trashForever = useProfileStore((s) => s.trashCard);
  const untrash = useProfileStore((s) => s.untrashCard);
  const [pause, setPause] = useState(false);
  const [hearted, setHearted] = useState<string[]>([]);
  const last = useRef<{ id: string; kind: 'dismiss' | 'skip' | 'trash' | 'again' } | null>(null);
  /** One reserved row above the buttons: the swipe hint, or Undo for a few seconds after a move. */
  const [undoBar, setUndoBar] = useState<{ label: string; run: () => void } | null>(null);

  const card = g.cardQueue[g.currentCardIndex];
  const ended = g.sessionPhase === 'end';
  const st = useSettingsStore();
  const [trashAsk, setTrashAsk] = useState(false);
  /** The swipe hint is only for a player's first game. */
  const [firstGame, setFirstGame] = useState(false);
  useEffect(() => { try { setFirstGame(!window.localStorage.getItem('tagai-games-finished')); } catch { /* ignore */ } }, []);
  const [tools, setTools] = useState(false);
  useWakeLock(st.keepAwake && !ended && g.cardQueue.length > 0);

  // The undo bar makes no sense once the recap is up.
  useEffect(() => { if (ended) { useToastStore.setState({ toasts: [] }); setUndoBar(null); } }, [ended]);
  // The pass screen covers the bar and has its own Undo, so the seconds only count once the phone is passed.
  useEffect(() => {
    if (!undoBar || g.showPassPrompt) return;
    const t = setTimeout(() => setUndoBar(null), st.undoSeconds * 1000);
    return () => clearTimeout(t);
  }, [undoBar, g.showPassPrompt, st.undoSeconds]);

  // Later games deal cards this table has not had lately.
  const shownId = g.currentCardState === 'revealed' && card?.cardType !== 'wild' ? card?.id : undefined;
  // Saved a moment later, so writing to the phone never lands in the middle of the flip.
  useEffect(() => { if (shownId) setTimeout(() => rememberSeen(shownId), 600); }, [shownId]);

  // Mark the room as ended once, so the lobby doesn't offer "resume".
  useEffect(() => {
    // Online rooms stay 'active' on the server through the recap; leaving the recap ends them.
    if (!ended || !room || room.online || room.status !== 'active') return;
    rooms.update(code, (r) => ({ ...r, status: 'ended' }));
    // Runs once per game: counts it, then asks for the coins that come with a first finished game. After Keep going it is already counted.
    if (!useGameStore.getState().extended) void countGame('finish', g.cardsPlayed).then(checkRewards);
  }, [ended, room, code, g.cardsPlayed]);

  // Online: only the game phone plays. It reports every move so the others can watch, and carries on from the saved game when it just took over.
  const online = ROOMS_ON && !!room?.online;
  const iRun = online ? room?.gamePhone === profile?.id : room?.hostId === profile?.id;
  const [loadingGame, setLoadingGame] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    if (!online || !iRun || loaded.current || !profile) return;
    loaded.current = true;
    if (useGameStore.getState().cardQueue.length > 0) return;
    setLoadingGame(true);
    void takeOverGame(code).then((ok) => { setLoadingGame(false); if (!ok) toast('Could not load the game. Check your connection.', { tone: 'warn' }); });
  }, [online, iRun, code, profile]);
  const nonDrinking = !!room?.config.nonDrinkingMode;
  useEffect(() => {
    if (!online || !iRun) return;
    return startPublisher(code, nonDrinking, () => { g.resetGame(); toast('Another phone is running the game now.', {}); router.replace(`/game/${code}`); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, iRun, code, nonDrinking]);

  // Leaving the recap: the finished game is cleared once this page is gone. Clearing it first showed "No game running here".
  const leaving = useRef(false);
  useEffect(() => () => { if (leaving.current) useGameStore.getState().resetGame(); }, []);

  const [newIds, setNewIds] = useState<string[]>([]);
  const seenPlayers = useRef<Set<string> | null>(null);
  // Someone joined while the game runs: they take a turn after everyone else, and the pause menu shows them as new.
  useEffect(() => {
    if (!online || !iRun || !room || g.cardQueue.length === 0) return;
    if (!seenPlayers.current) { seenPlayers.current = new Set(room.players.map((p) => p.userId)); return; }
    const fresh = room.players.filter((p) => !seenPlayers.current!.has(p.userId));
    if (fresh.length === 0) return;
    fresh.forEach((p) => { seenPlayers.current!.add(p.userId); g.addPlayerToTurns({ id: p.userId, name: p.displayName, avatarUrl: p.avatarUrl }); toast(`${p.displayName} joined the game`, { tone: 'ok' }); });
    setNewIds((n) => [...n, ...fresh.map((p) => p.userId)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, iRun, room?.players, g.cardQueue.length]);
  if (!ready || !profile || status === 'loading') return <Splash />;

  if (loadingGame || (online && iRun && g.cardQueue.length === 0 && !loaded.current)) return <Splash />;
  if (status === 'missing' || !room || !iRun || (g.cardQueue.length === 0 && !ended)) {
    return (
      <div className="flex min-h-dvh flex-col items-start justify-center gap-4 px-5">
        <h1 className="text-6xl">No game running here</h1>
        <p className="text-muted">Go back and start a new game.</p>
        <Link href="/" className="w-full max-w-xs"><Button full>Go home</Button></Link>
      </div>
    );
  }

  if (ended) {
    return (
      <Recap
        nonDrinking={nonDrinking}
        saved={hearted.map((id) => g.cardQueue.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c)}
        mode={g.gameMode} deckName={roomPlan(room).label} played={g.cardsPlayed} skipped={g.skippedCount} hearted={g.heartedCount}
        // Only when the cards ran out. After End game the table chose to stop.
        more={g.cardsPlayed >= g.cardCountTarget ? moreCards(g.bufferCards.length) : 0}
        onMore={() => { g.keepGoing(); if (!room.online) rooms.update(code, (r) => ({ ...r, status: 'active' })); }}
        onHome={() => { if (room.online) { g.resetGame(); void finishGame(code, 'ended'); } else leaving.current = true; router.replace('/'); }}
        onAgain={() => {
          if (room.online) {
            g.resetGame();
            void finishGame(code, 'lobby').then(() => router.replace(`/game/${code}${room.hostId === profile.id ? '/setup' : ''}`));
            return;
          }
          leaving.current = true;
          rooms.update(code, (r) => ({ ...r, status: 'lobby', agreedPlayers: [] }));
          router.replace(`/game/${code}/setup`);
        }}
      />
    );
  }

  const current = getCurrentPlayer(g.turnRotation);
  const next = getNextPlayer(g.turnRotation);
  const revealed = g.currentCardState === 'revealed';
  const isHearted = !!card && liked.includes(card.id);

  const reveal = () => {
    g.flipCard();
    if (card?.cardType === 'wild' && card.wildCardType) g.applyWildCardEffect(card.wildCardType);
    else if (card?.rule) g.setRule(card.rule);
  };

  const resolve = (kind: 'dismiss' | 'skip' | 'trash' | 'again') => {
    if (!card) return;
    last.current = { id: card.id, kind };
    if (!hasSeenHints) markHintsSeen();
    if (kind === 'dismiss') g.dismissCard();
    else if (kind === 'again') g.againCard();
    else if (kind === 'skip') g.skipCard();
    else {
      trashForever(card.id);
      g.trashCard();
    }
    setUndoBar({ label: kind === 'trash' ? 'Card trashed' : kind === 'skip' ? 'Skipped. Still your turn.' : kind === 'again' ? 'Another card for you' : 'Next card', run: undo });
  };

  function undo() {
    const l = last.current;
    if (l?.kind === 'trash') untrash(l.id);
    g.undoLastCard();
    haptic('warn');
  }

  /** Back to the previous card: same player. Works up to 5 cards back. */
  const goBack = () => {
    const snap = g.history[g.history.length - 1];
    if (!snap) return;
    const id = (snap.kind === 'trash' ? snap.cardQueue : g.cardQueue)[snap.currentCardIndex]?.id;
    if (snap.kind === 'trash' && id) untrash(id);
    g.prevCard();
    setUndoBar(null);
    haptic('warn');
  };

  const heart = () => {
    if (!card) return;
    // Tapping Liked again takes the like back.
    if (isHearted) {
      unsaveCard(card.id);
      if (hearted.includes(card.id)) g.unheartCard();
      setHearted((h) => h.filter((i) => i !== card.id));
      setUndoBar(null);
      haptic('tap');
      return;
    }
    g.heartCard();
    saveCard(card.id);
    setHearted((h) => [...h, card.id]);
    haptic('success');
    setUndoBar({ label: 'Liked', run: () => { unsaveCard(card.id); g.unheartCard(); setHearted((h) => h.filter((i) => i !== card.id)); } });
  };

  const report = async () => {
    if (!card) return;
    if (!signedIn) { toast('Sign in to report a card.', {}); return; }
    const wild = card.cardType === 'wild' && card.wildCardType;
    const res = await reportCard(wild ? `wild-${wild}` : card.id, wild ? `Wild card: ${WILD_CARD_DEFINITIONS[wild].title}` : card.text);
    toast(res.ok ? 'Thanks. An admin will check it.' : res.error ?? 'Could not send the report.', { tone: res.ok ? 'ok' : 'warn' });
  };

  return (
    <div data-mode={g.gameMode} className="flex h-dvh flex-col px-4 safe-top safe-bottom">
      <h1 className="sr-only">TagAi game</h1>
      <header className="space-y-3 pb-3 [@media(max-height:700px)]:space-y-2 [@media(max-height:700px)]:pb-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar value={current.avatarUrl} name={current.name} size={52} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-muted">{revealed && card?.everyone ? 'Reads the card' : 'Your turn'}</p>
              <p className="display"><FitName name={current.name} max={2.25} min={0.75} oneLine /></p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={goBack} disabled={g.history.length === 0} aria-label="Previous card" className="flex h-tap w-tap items-center justify-center rounded-xl border-2 border-line disabled:opacity-30"><Icon name="undo" /></button>
            <button onClick={() => setPause(true)} aria-label="Pause menu" className="flex h-tap w-tap items-center justify-center rounded-xl border-2 border-line"><Icon name="pause" /></button>
          </div>
        </div>
        <div className="flex min-h-tap flex-wrap items-center justify-between gap-x-3 text-sm [@media(max-height:700px)]:min-h-0 font-bold text-muted [&>*]:whitespace-nowrap">
          <span>Card {Math.min(g.cardsPlayed + 1, g.cardCountTarget)} of {g.cardCountTarget}</span>
          {room.config.nonDrinkingMode && <span className="rounded-full bg-ok px-2 py-0.5 text-bg">Non-drinking</span>}
        </div>
        {g.activeRule && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-[rgb(190_222_58)] px-3 py-2 text-base font-extrabold text-[rgb(24_19_16)]">
            <span className="sign shrink-0 text-sm">Rule on</span>
            <span className="min-w-0">{fillDrink(g.activeRule, room.config.nonDrinkingMode)}</span>
          </p>
        )}
      </header>

      <main className="min-h-0 flex-1 [perspective:1200px]">
        {card && <PlayCard card={card} revealed={revealed} onReveal={reveal} onDone={() => resolve('dismiss')} onRule={(t) => g.setRule(t)} nonDrinking={room.config.nonDrinkingMode} players={g.turnRotation.players.length} />}
      </main>

      <div className="flex h-16 items-center py-2">
        {undoBar ? (
          <div role="status" className="flex h-12 w-full items-center justify-between gap-3 rounded-xl border-2 border-line bg-panel pl-4 pr-1">
            <span className="min-w-0 truncate text-lg font-bold">{undoBar.label}</span>
            <button onClick={() => { undoBar.run(); setUndoBar(null); }} className="h-11 shrink-0 rounded-lg bg-accent px-5 text-lg font-extrabold text-onaccent active:translate-y-px">Undo</button>
          </div>
        ) : (
          <p className="flex w-full items-center justify-center gap-3 text-base font-extrabold text-muted">
            {revealed && st.swipe && firstGame ? (
              <>
                <span aria-hidden className="swipe-hint" style={{ '--x': '-7px' } as React.CSSProperties}><Icon name="chevron" size={22} className="rotate-180" /></span>
                Swipe for next
                <span aria-hidden className="swipe-hint" style={{ '--x': '7px' } as React.CSSProperties}><Icon name="chevron" size={22} /></span>
              </>
            ) : null}
          </p>
        )}
      </div>

      <footer inert={!revealed} className={cn('grid grid-cols-4 gap-2 transition-opacity', st.leftHanded && '[direction:rtl] [&>*]:[direction:ltr]', !revealed && 'pointer-events-none opacity-30')}>
        <Button variant="secondary" className="!h-[4.75rem] flex-col !gap-1 !px-0 text-sm" onClick={() => (st.confirmTrash ? setTrashAsk(true) : resolve('trash'))} aria-label="Trash this card"><Icon name="trash" />Trash</Button>
        <Button variant="secondary" className="!h-[4.75rem] flex-col !gap-1 !px-0 text-sm" onClick={() => resolve('skip')} aria-label="Skip, new card for the same player"><Icon name="skip" />Skip</Button>
        <Button variant="secondary" className={cn('!h-[4.75rem] flex-col !gap-1 !px-0 text-sm', isHearted && '!text-accent')} onClick={heart} aria-pressed={isHearted} aria-label={isHearted ? 'Liked, tap to remove the like' : 'Like this card'}><Icon name="heart" filled={isHearted} />{isHearted ? 'Liked' : 'Like'}</Button>
        <Button className="!h-[4.75rem] flex-col !gap-1 !px-0 text-sm" onClick={() => resolve('dismiss')} aria-label="Next card"><Icon name="check" />Next</Button>
      </footer>

      <AnimatePresence>
        {g.showPassPrompt && !ended && <PassOverlay name={current.name} avatar={current.avatarUrl} onReady={() => { g.dismissPassPrompt(); }} onUndo={undoBar ? () => { undoBar.run(); setUndoBar(null); } : undefined} />}
      </AnimatePresence>

      <PauseSheet
        open={pause} onClose={() => setPause(false)} room={room}
        players={g.turnRotation.players}
        onTools={() => { setPause(false); setTools(true); }}
        onFocus={(k) => { const n = g.focusNext(k); toast(n > 0 ? `Next up: ${FOCUS_RULES[k as 'deep' | 'dares'].label}` : 'No matching cards left', {}); }}
        onAddPlayer={(name) => { rememberName(name); const id = `guest-${Math.random().toString(36).slice(2, 10)}`; const av = `c${(g.turnRotation.players.length + 2) % 10}`; g.addPlayerToTurns({ id, name, avatarUrl: av }); rooms.update(code, (r) => withPlayer(r, { id, userId: id, displayName: name, avatarUrl: av, isGuest: true })); }}
        onMove={g.movePlayer}
        onReport={() => void report()}
        onRemovePlayer={(id) => { g.removePlayerFromTurns(id); rooms.update(code, (r) => ({ ...r, players: r.players.filter((p) => p.userId !== id) })); }}
        onEnd={() => { setPause(false); g.endGame(); }}
        currentIndex={g.turnRotation.currentIndex} newIds={newIds}
        others={online ? room.players.filter((p) => !p.isGuest && p.userId !== profile.id).map((p) => ({ id: p.userId, name: p.displayName, avatarUrl: p.avatarUrl })) : []}
        onPass={async (to) => {
          const res = await transferGame(code, to);
          if (!res.ok) { toast(res.error, { tone: 'warn' }); return; }
          setPause(false);
          rooms.update(code, (r) => ({ ...r, gamePhone: to, gameView: res.reply.data.gameView ?? null }));
          router.replace(`/game/${code}`);
        }}
      />
      <ToolsSheet open={tools} onClose={() => setTools(false)} players={g.turnRotation.players.map((p) => p.name)} />
      <ConfirmSheet open={trashAsk} title="Trash this card?" body="You won't see this card again. You can undo it in Settings." confirmLabel="Trash card" danger onConfirm={() => resolve('trash')} onClose={() => setTrashAsk(false)} />
      <span className="sr-only">Next up: {next.name}</span>
    </div>
  );
}
