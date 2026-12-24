/**
 * Game Store — Zustand store for managing all gameplay state on the host device.
 *
 * During active gameplay, the host device maintains the full game state locally:
 * card queue, heat level, turn rotation, cards played, and escalation effects.
 * This ensures zero-latency card draws regardless of network conditions.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { lazyStorage } from '@/lib/storage';
import { calculateHeat, heatPace, QueuedCard } from '@/lib/game/escalation-engine';
import { advanceTurn, TurnState } from '@/lib/game/turn-rotation';
import { buildCardQueue, buildBasketQueue, CardQueueConfig, BasketQueue, placeWilds } from '@/lib/game/card-queue-builder';
import { deckOf, type DeckId } from '@/lib/game/decks';
import { GAME_MODES, blendModes } from '@/lib/game/game-modes';
import { WILD_CARD_DEFINITIONS, decrementHeatSpike, decrementCrownImmunity } from '@/lib/game/wild-cards';
import { cardCost, round3 } from '@/lib/game/pot';
import { focusUpcoming, addToTurns, movePlayer as movePlayerInTurns, type FocusKind } from '@/lib/game/mid-game';
import { GameMode, WildCardType } from '@/types/game';

// ─── State Interface ─────────────────────────────────────────────────────────

/** Everything an undo needs to put the table back where it was. */
export interface UndoSnapshot {
  cardQueue: QueuedCard[];
  bufferCards: QueuedCard[];
  currentCardIndex: number;
  cardsPlayed: number;
  /** Missing in games saved before D113. */
  cardCountTarget?: number;
  heatLevel: number;
  consecutiveSkips: number;
  heatSpikeRemaining: number;
  preSpikeHeat: number;
  turnRotation: TurnState;
  crownImmunityRemaining: number;
  sessionPhase: 'lobby' | 'setup' | 'play' | 'end';
  pot: number;
  /** Whose turn it was, so going back still works when players were added or moved. */
  playerId?: string;
  kind: 'dismiss' | 'trash' | 'skip' | 'again';
}

export interface GameState {
  /** The last few card moves, newest last. In memory only. */
  history: UndoSnapshot[];
  // Queue state
  cardQueue: QueuedCard[];
  bufferCards: QueuedCard[];
  currentCardIndex: number;

  // Session metrics
  cardsPlayed: number;
  cardCountTarget: number;
  gameMode: GameMode;
  skippedCount: number;
  heartedCount: number;
  peakHeat: number;

  // Escalation
  heatLevel: number;
  consecutiveSkips: number;
  heatSpikeRemaining: number;
  preSpikeHeat: number;

  // Turn management
  turnRotation: TurnState;
  crownImmunityRemaining: number;

  /** Short line of the rule card in force. Cleared by the next wild card. */
  activeRule: string | null;

  // UI state
  currentCardState: 'face_down' | 'revealed' | 'dismissing';
  showPassPrompt: boolean;
  sessionPhase: 'lobby' | 'setup' | 'play' | 'end';

  // Coin pot (remaining and starting coins; refunded is what went back at the end)
  pot: number;
  potStart: number;
  potRefunded: number;

  // Undo
  undoSnapshot: UndoSnapshot | null;

  // Actions
  flipCard: () => void;
  /** Turns a rule on (a rule card was revealed) or off (null, a wild card came up). */
  setRule: (rule: string | null) => void;
  dismissCard: () => void;
  /** Done, then another card for the same player. */
  againCard: () => void;
  skipCard: () => void;
  trashCard: () => void;
  heartCard: () => void;
  /** Takes one like off the recap count (a like that was tapped again). */
  unheartCard: () => void;
  undoLastCard: () => void;
  /** Goes back to the previous card (up to 5 times): its player, heat and count come back. Not saved with the game. */
  prevCard: () => boolean;
  advanceToNextCard: () => void;
  dismissPassPrompt: () => void;
  adjustHeat: (delta: number) => void;
  removePlayerFromTurns: (playerId: string) => void;
  endGame: () => void;
  resetGame: () => void;
  initializeQueue: (config: CardQueueConfig, library: QueuedCard[]) => void;
  /** Starts a game from a queue built out of a basket (cards bought per deck). */
  initializeBasket: (queue: BasketQueue, gameMode: GameMode) => void;
  applyWildCardEffect: (wildCardType?: WildCardType) => void;
  /** Pulls deep questions or dares forward in the queue. Returns how many cards matched. */
  focusNext: (kind: FocusKind) => number;
  /** Switches to another deck for the rest of the game. */
  changeMood: (deck: DeckId, library: QueuedCard[], opts: { comfortFilters: string[]; trashedCardIds: string[] }) => void;
  addPlayerToTurns: (p: { id: string; name: string; avatarUrl: string }) => void;
  movePlayer: (id: string, dir: -1 | 1) => void;
  /** Adds more cards after the last one (pay as you go) and carries on playing. */
  extendQueue: (cards: QueuedCard[], buffer: QueuedCard[]) => void;
  /** Keep going on the end screen: up to 30 more cards from the ones not dealt yet (D113). */
  keepGoing: () => void;
  /** Keep going was used, so this game is already counted as finished. */
  extended: boolean;
  /** Sets the pot at game start. */
  fundPot: (coins: number) => void;
  /** Adds coins mid-game. */
  topUpPot: (coins: number) => void;
  /** Takes coins out of the pot (heat up). Returns false when the pot cannot cover it. */
  spendPot: (coins: number) => boolean;
  /** Marks what was returned to the wallet and empties the pot. */
  settlePot: () => number;
}

/** `again` finishes this card and draws the next one for the same player (the phone is not passed). */
type CardAction = 'dismiss' | 'trash' | 'skip' | 'again';

const INITIAL: Pick<
  GameState,
  | 'history'
  | 'cardQueue' | 'bufferCards' | 'currentCardIndex' | 'cardsPlayed' | 'cardCountTarget'
  | 'gameMode' | 'skippedCount' | 'heartedCount' | 'peakHeat' | 'heatLevel'
  | 'consecutiveSkips' | 'heatSpikeRemaining' | 'preSpikeHeat' | 'turnRotation'
  | 'crownImmunityRemaining' | 'currentCardState' | 'showPassPrompt' | 'sessionPhase'
  | 'undoSnapshot' | 'pot' | 'potStart' | 'potRefunded' | 'activeRule' | 'extended'
> = {
  history: [],
  extended: false,
  activeRule: null,
  cardQueue: [],
  bufferCards: [],
  currentCardIndex: 0,
  cardsPlayed: 0,
  cardCountTarget: 20,
  gameMode: 'barkada',
  skippedCount: 0,
  heartedCount: 0,
  peakHeat: 1.0,
  heatLevel: 1.0,
  consecutiveSkips: 0,
  heatSpikeRemaining: 0,
  preSpikeHeat: 0,
  turnRotation: { players: [], currentIndex: 0 },
  crownImmunityRemaining: 0,
  currentCardState: 'face_down',
  showPassPrompt: false,
  sessionPhase: 'lobby',
  undoSnapshot: null,
  pot: 0,
  potStart: 0,
  potRefunded: 0,
};

function currentPlayerIdOf(t: TurnState): string | undefined {
  return [...t.players].sort((a, b) => a.turnOrder - b.turnOrder)[t.currentIndex % Math.max(1, t.players.length)]?.id;
}

function snapshot(state: GameState, kind: CardAction): UndoSnapshot {
  return {
    cardQueue: state.cardQueue,
    bufferCards: state.bufferCards,
    currentCardIndex: state.currentCardIndex,
    cardsPlayed: state.cardsPlayed,
    cardCountTarget: state.cardCountTarget,
    heatLevel: state.heatLevel,
    consecutiveSkips: state.consecutiveSkips,
    heatSpikeRemaining: state.heatSpikeRemaining,
    preSpikeHeat: state.preSpikeHeat,
    turnRotation: state.turnRotation,
    crownImmunityRemaining: state.crownImmunityRemaining,
    sessionPhase: state.sessionPhase,
    pot: state.pot,
    playerId: currentPlayerIdOf(state.turnRotation),
    kind,
  };
}

/**
 * Applies the effects shared by dismissing, skipping and trashing a card:
 * heat, turn rotation, counters, heat-spike/crown countdowns, heat-driven
 * steering of the next card, and the end-of-game check.
 */
function resolveCard(state: GameState, action: CardAction): Partial<GameState> {
  const event = action === 'skip' ? 'skip' : 'dismiss';
  /** Skip and Another card both give the same player a new card. */
  const keepTurn = action === 'again' || action === 'skip';
  const consecutiveSkips = action === 'skip' ? state.consecutiveSkips + 1 : 0;

  const { newHeat } = calculateHeat({
    currentHeat: state.heatLevel,
    event,
    consecutiveSkips,
    gameMode: state.gameMode,
    pace: heatPace(state.cardCountTarget),
  });

  const newHeatSpikeRemaining = decrementHeatSpike(state.heatSpikeRemaining);
  let effectiveHeat = newHeat;
  if (state.heatSpikeRemaining > 0 && newHeatSpikeRemaining === 0) {
    effectiveHeat = state.preSpikeHeat; // spike over: back to the pre-spike level
  }

  const cardQueue = [...state.cardQueue];
  const bufferCards = [...state.bufferCards];

  // A skipped or trashed card does not use up the game (D113): an undealt card takes its place. With none left,
  // the game gets one card shorter instead, so the count on screen stays true.
  const free = action === 'skip' || action === 'trash';
  const spare = free ? bufferCards.shift() : undefined;
  if (spare) cardQueue.push(spare);
  const cardCountTarget = state.cardCountTarget - (free && !spare ? 1 : 0);

  const newCardsPlayed = state.cardsPlayed + (free ? 0 : 1);
  const newCardIndex = state.currentCardIndex + 1;
  const shouldEnd = newCardsPlayed >= cardCountTarget;
  // No heat steering any more (D94): the stack is played in the random order it was dealt.

  return {
    cardQueue,
    bufferCards,
    heatLevel: effectiveHeat,
    peakHeat: Math.max(state.peakHeat, effectiveHeat),
    turnRotation: keepTurn ? state.turnRotation : advanceTurn(state.turnRotation),
    cardsPlayed: newCardsPlayed,
    cardCountTarget,
    currentCardIndex: newCardIndex,
    currentCardState: 'face_down',
    consecutiveSkips,
    skippedCount: state.skippedCount + (action === 'skip' ? 1 : 0),
    heatSpikeRemaining: newHeatSpikeRemaining,
    crownImmunityRemaining: decrementCrownImmunity(state.crownImmunityRemaining),
    sessionPhase: shouldEnd ? 'end' : state.sessionPhase,
    showPassPrompt: !shouldEnd && !keepTurn,
    pot: round3(Math.max(0, state.pot - (state.cardQueue[state.currentCardIndex] ? cardCost(state.cardQueue[state.currentCardIndex]) : 0))),
    undoSnapshot: snapshot(state, action),
    history: [...state.history.slice(-4), snapshot(state, action)],
  };
}

/** Cards that Keep going adds: 30, or all that are left when that is fewer. */
export const moreCards = (left: number): number => Math.min(30, left);

// ─── Store Creation ──────────────────────────────────────────────────────────

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...INITIAL,

      flipCard: () => set({ currentCardState: 'revealed' }),
      setRule: (rule) => set({ activeRule: rule }),

      focusNext: (kind) => {
        if (kind === 'mix') return 0;
        const st = get();
        const r = focusUpcoming(st.cardQueue, st.bufferCards, st.currentCardIndex, kind);
        set({ cardQueue: r.queue, bufferCards: r.buffer });
        return r.matched;
      },
      changeMood: (deckId, library, opts) => {
        const st = get();
        const def = deckOf(deckId);
        if (!def) return;
        const seen = st.cardQueue.slice(0, st.currentCardIndex + 1).map((c) => c.id);
        const remaining = st.cardCountTarget - st.currentCardIndex - 1;
        if (remaining <= 0) { set({ gameMode: def.mode }); return; }
        const built = buildBasketQueue(
          { basket: { [deckId]: remaining }, comfortFilters: opts.comfortFilters, trashedCardIds: [...opts.trashedCardIds, ...seen], playerCount: st.turnRotation.players.length, fitPlayers: true },
          library,
        );
        if (built.cards.length === 0) return;
        set({
          gameMode: def.mode,
          cardQueue: [...st.cardQueue.slice(0, st.currentCardIndex + 1), ...built.cards.slice(0, remaining)],
          bufferCards: built.buffer,
        });
      },
      addPlayerToTurns: (p) => set((s) => ({ turnRotation: addToTurns(s.turnRotation, p) })),
      movePlayer: (id, dir) => set((s) => ({ turnRotation: movePlayerInTurns(s.turnRotation, id, dir) })),

      extendQueue: (cards, buffer) => set((s) => ({
        cardQueue: [...s.cardQueue, ...cards],
        bufferCards: buffer,
        cardCountTarget: s.cardCountTarget + cards.length,
        sessionPhase: 'play',
        currentCardState: 'face_down',
        showPassPrompt: false,
        undoSnapshot: null,
        history: [], // going back past this point would bring the shorter stack back
      })),
      keepGoing: () => {
        const { bufferCards, cardQueue } = get();
        const n = moreCards(bufferCards.length);
        if (n === 0) return;
        const shown = cardQueue.flatMap((c) => (c.cardType === 'wild' && c.wildCardType ? [c.wildCardType] : []));
        get().extendQueue(placeWilds(bufferCards.slice(0, n), Math.random, shown), bufferCards.slice(n));
        // The turn already moved on with the last card, so the phone still has to be passed.
        set({ extended: true, showPassPrompt: true });
      },
      fundPot: (coins) => set({ pot: coins, potStart: coins, potRefunded: 0 }),
      topUpPot: (coins) => set((s) => ({ pot: round3(s.pot + coins), potStart: round3(s.potStart + coins) })),
      spendPot: (coins) => {
        if (get().pot + 1e-9 < coins) return false;
        set((s) => ({ pot: round3(s.pot - coins) }));
        return true;
      },
      settlePot: () => {
        const left = get().pot;
        if (left <= 0) return 0;
        set({ pot: 0, potRefunded: left });
        return left;
      },

      /** Swipe / "Next": heat +0.3, advances the turn. */
      dismissCard: () => set((state) => resolveCard(state, 'dismiss')),

      /** The same player gets another card, and this one counts. */
      againCard: () => set((state) => resolveCard(state, 'again')),

      /** "Skip": heat −0.1 (−0.5 on every 3rd skip in a row). The same player gets a new card and it does not count. */
      skipCard: () => set((state) => resolveCard(state, 'skip')),

      /** Trash: passes the turn like a dismiss, but does not count as a card played. */
      trashCard: () => set((state) => resolveCard(state, 'trash')),

      /** Heart: heat +0.5. Does not advance the turn or count as a played card. */
      heartCard: () => {
        const state = get();
        const { newHeat } = calculateHeat({
          currentHeat: state.heatLevel,
          event: 'heart',
          consecutiveSkips: state.consecutiveSkips,
          gameMode: state.gameMode,
          pace: heatPace(state.cardCountTarget),
        });

        const newHeatSpikeRemaining = decrementHeatSpike(state.heatSpikeRemaining);
        let effectiveHeat = newHeat;
        if (state.heatSpikeRemaining > 0 && newHeatSpikeRemaining === 0) {
          effectiveHeat = state.preSpikeHeat;
        }

        set({
          heatLevel: effectiveHeat,
          peakHeat: Math.max(state.peakHeat, effectiveHeat),
          heartedCount: state.heartedCount + 1,
          heatSpikeRemaining: newHeatSpikeRemaining,
          crownImmunityRemaining: decrementCrownImmunity(state.crownImmunityRemaining),
        });
      },

      unheartCard: () => set((s) => ({ heartedCount: Math.max(0, s.heartedCount - 1) })),

      /** Puts the table back to just before the last dismiss/skip/trash. */
      undoLastCard: () => {
        const snap = get().undoSnapshot;
        if (!snap) return;
        const { kind, ...restore } = snap;
        void kind;
        set({
          ...restore,
          skippedCount: Math.max(0, get().skippedCount - (kind === 'skip' ? 1 : 0)),
          currentCardState: 'revealed',
          showPassPrompt: false,
          undoSnapshot: null,
          history: get().history.slice(0, -1),
        });
      },

      prevCard: () => {
        const st = get();
        const snap = st.history[st.history.length - 1];
        if (!snap) return false;
        // These two changed the stack itself, so the stack goes back too.
        const swapped = snap.kind === 'trash' || snap.kind === 'skip';
        const card = (swapped ? snap.cardQueue : st.cardQueue)[snap.currentCardIndex];
        const sorted = [...st.turnRotation.players].sort((a, b) => a.turnOrder - b.turnOrder);
        const at = snap.playerId ? sorted.findIndex((p) => p.id === snap.playerId) : -1;
        set({
          ...(swapped ? { cardQueue: snap.cardQueue, bufferCards: snap.bufferCards, cardCountTarget: snap.cardCountTarget ?? st.cardCountTarget } : {}),
          currentCardIndex: snap.currentCardIndex,
          cardsPlayed: snap.cardsPlayed,
          heatLevel: snap.heatLevel,
          consecutiveSkips: snap.consecutiveSkips,
          heatSpikeRemaining: snap.heatSpikeRemaining,
          preSpikeHeat: snap.preSpikeHeat,
          crownImmunityRemaining: snap.crownImmunityRemaining,
          skippedCount: Math.max(0, st.skippedCount - (snap.kind === 'skip' ? 1 : 0)),
          // The coin for that card goes back into the pot; replaying it charges again.
          pot: round3(st.pot + (card ? cardCost(card) : 0)),
          turnRotation: { ...st.turnRotation, players: sorted, currentIndex: at >= 0 ? at : st.turnRotation.currentIndex },
          sessionPhase: 'play',
          currentCardState: 'revealed',
          showPassPrompt: false,
          undoSnapshot: null,
          history: st.history.slice(0, -1),
        });
        return true;
      },

      /** Legacy: moves one card forward without any scoring. */
      advanceToNextCard: () =>
        set((state) => ({
          currentCardIndex: state.currentCardIndex + 1,
          currentCardState: 'face_down',
          showPassPrompt: false,
        })),

      /** Hides the "Pass to X" prompt (the card index already advanced). */
      dismissPassPrompt: () => set({ showPassPrompt: false }),

      /** Host heat override from the pause menu. */
      adjustHeat: (delta) =>
        set((state) => {
          const cap = state.gameMode === 'family' ? 2 : 5;
          const heatLevel = Math.max(1, Math.min(cap, state.heatLevel + delta));
          return { heatLevel, peakHeat: Math.max(state.peakHeat, heatLevel) };
        }),

      removePlayerFromTurns: (playerId) =>
        set((state) => {
          const players = state.turnRotation.players.filter((p) => p.id !== playerId);
          if (players.length === 0) return {};
          const removedIndex = state.turnRotation.players.findIndex((p) => p.id === playerId);
          let currentIndex = state.turnRotation.currentIndex;
          if (removedIndex !== -1 && removedIndex < currentIndex) currentIndex -= 1;
          return { turnRotation: { players, currentIndex: currentIndex % players.length } };
        }),

      endGame: () => set({ sessionPhase: 'end', showPassPrompt: false }),

      resetGame: () => set({ ...INITIAL }),

      /**
       * Builds the queue and enters the play phase. If the library is too small
       * for the requested count, cardCountTarget shrinks to what is available.
       */
      initializeQueue: (config, library) => {
        const result = buildCardQueue(config, library);
        const modeConfig = config.extraModes?.length ? blendModes([config.gameMode, ...config.extraModes]) : GAME_MODES[config.gameMode];
        const target = Math.max(1, Math.min(config.cardCountTarget, result.cards.length || config.cardCountTarget));

        set({
          ...INITIAL,
          cardQueue: result.cards,
          bufferCards: result.buffer,
          cardCountTarget: result.cards.length > 0 ? target : config.cardCountTarget,
          gameMode: config.gameMode,
          heatLevel: modeConfig.entryHeat,
          peakHeat: modeConfig.entryHeat,
          turnRotation: get().turnRotation,
          sessionPhase: 'play',
        });
      },

      initializeBasket: (queue, gameMode) => {
        const entry = blendModes(queue.modes.length ? queue.modes : [gameMode]).entryHeat;
        set({
          ...INITIAL,
          cardQueue: queue.cards,
          bufferCards: queue.buffer,
          cardCountTarget: queue.target,
          gameMode,
          heatLevel: entry,
          peakHeat: entry,
          turnRotation: get().turnRotation,
          sessionPhase: 'play',
        });
      },

      /** Every wild card is +0.5 heat. The challenge itself is played at the table, nothing lingers. */
      applyWildCardEffect: () => {
        const state = get();
        const { newHeat } = calculateHeat({
          currentHeat: state.heatLevel,
          event: 'wild_card',
          consecutiveSkips: state.consecutiveSkips,
          gameMode: state.gameMode,
          pace: heatPace(state.cardCountTarget),
        });
        set({ heatLevel: newHeat, peakHeat: Math.max(state.peakHeat, newHeat), activeRule: null });
      },
    }),
    {
      name: 'tagai-game',
      version: 3,
      // Version 3 changed the wild cards: take any old ones out of a saved game's queue.
      migrate: (persisted) => {
        const s = persisted as { cardQueue?: QueuedCard[]; bufferCards?: QueuedCard[] };
        const known = Object.keys(WILD_CARD_DEFINITIONS);
        const gone = (c: QueuedCard) => c.cardType === 'wild' && !known.includes(c.wildCardType as string);
        if (Array.isArray(s?.cardQueue)) s.cardQueue = s.cardQueue.filter((c) => !gone(c));
        if (Array.isArray(s?.bufferCards)) s.bufferCards = s.bufferCards.filter((c) => !gone(c));
        return s as never;
      },
      storage: lazyStorage(),
      skipHydration: true,
      partialize: (state) => ({
        cardQueue: state.cardQueue,
        bufferCards: state.bufferCards,
        currentCardIndex: state.currentCardIndex,
        cardsPlayed: state.cardsPlayed,
        cardCountTarget: state.cardCountTarget,
        gameMode: state.gameMode,
        skippedCount: state.skippedCount,
        heartedCount: state.heartedCount,
        peakHeat: state.peakHeat,
        heatLevel: state.heatLevel,
        consecutiveSkips: state.consecutiveSkips,
        heatSpikeRemaining: state.heatSpikeRemaining,
        preSpikeHeat: state.preSpikeHeat,
        turnRotation: state.turnRotation,
        crownImmunityRemaining: state.crownImmunityRemaining,
        currentCardState: state.currentCardState,
        showPassPrompt: state.showPassPrompt,
        sessionPhase: state.sessionPhase,
        undoSnapshot: state.undoSnapshot,
        pot: state.pot,
        potStart: state.potStart,
        potRefunded: state.potRefunded,
        activeRule: state.activeRule,
        extended: state.extended,
      }),
    }
  )
);
