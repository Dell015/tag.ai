import { rooms, skipTopics, type Room } from '@/lib/data/rooms';
import { libraryCards } from '@/lib/data/card-pool';
import { sourceCards } from '@/lib/data/game-source';
import { picksPool } from '@/lib/data/game-pool';
import { DECK_BY_ID } from '@/lib/game/decks';
import { useShopStore } from '@/stores/shop-store';
import { useGameStore } from '@/stores/game-store';
import { useProfileStore } from '@/stores/profile-store';
import { isPotValid, gameBasket, basketCost, basketCards } from '@/lib/game/pot';
import { basketNames, type Basket } from '@/lib/game/decks';
import { useSettingsStore, type GameLength } from '@/stores/settings-store';
import { holdBack, seenCards } from '@/lib/seen-cards';
import { buildBasketQueue, buildPoolQueue, eligibleCards, modeForBasket } from '@/lib/game/card-queue-builder';

/** A stack needs at least this many cards to be played. */
export const MIN_OWN_CARDS = 5;

/** The longest game one pot can pay for. */
export const MAX_CARDS = 500;

export const LAST_ROOM_KEY = 'tagai-last-room';

/** Every card that exists for this player: the library plus the packs they own. */
export function buildLibrary() {
  return libraryCards(true);
}

/** A game needs two players. Nobody taps to agree any more (D90): setting the seats is the agreement. */
export function enoughPlayers(room: Room): boolean {
  return room.players.length >= 2;
}

/** Players in the seat order the host arranged (turnOrder), numbered from 0. */
export function playOrder(room: Room) {
  return [...room.players].sort((a, b) => a.turnOrder - b.turnOrder).map((p, i) => ({ ...p, turnOrder: i }));
}

/** What the table bought: cards per deck, and what they cost in coins. */
export function roomBasket(room: Room) {
  const basket = gameBasket(room.config.potStyle ?? 'solo', room.config.basket, room.config.playerBaskets);
  return { basket, cards: basketCards(basket), coins: basketCost(basket) };
}

/** What the table plays: cards, coins and a name for the recap, from a built-in deck or the player's own source. */
export function roomPlan(room: Room) {
  const picks = room.config.picks;
  if (picks) {
    // Decks you own give every card, the rest their free starter cards (D95). The game plays the whole pool once,
    // in random order, with no repeats and no coins per card (D94).
    const pool = picksPool(picks, buildLibrary(), useShopStore.getState().owned);
    const cards = Math.min(pool.length, MAX_CARDS);
    const label = picks.decks.includes('chaos') ? DECK_BY_ID.chaos.name : [...picks.decks.map((id) => DECK_BY_ID[id]?.name ?? id), ...picks.sources.map((s) => s.name)].join(' + ');
    return { picks, pool, source: undefined, basket: {} as Basket, cards, coins: 0, label };
  }
  const src = room.config.source;
  if (src) {
    const cards = Math.min(sourceCards(src).length, MAX_CARDS);
    return { picks: undefined, pool: [] as ReturnType<typeof buildLibrary>, source: src, basket: {} as Basket, cards, coins: 0, label: src.name };
  }
  const { basket, cards, coins } = roomBasket(room);
  return { picks: undefined, pool: [] as ReturnType<typeof buildLibrary>, source: undefined, basket, cards, coins, label: basketNames(basket) };
}

/** What fits this table: topics to skip, trashed cards and the number of players. The setup count and the game both use it. */
const tableRules = (room: Room, trashedCardIds: string[]) =>
  ({ comfortFilters: skipTopics(room), trashedCardIds, playerCount: room.players.length, fitPlayers: true });

/** How many cards of a pool this table will really play. Wild cards come on top. */
export function tableCards(pool: ReturnType<typeof buildLibrary>, room: Room, trashedCardIds: string[]): number {
  return Math.min(eligibleCards({ pool, ...tableRules(room, trashedCardIds) }).length, MAX_CARDS);
}

/** How many of the table's cards one game deals. `all` plays every one (D113). */
export const gameCards = (available: number, length: GameLength): number => (length === 'all' ? available : Math.min(available, length));

/**
 * Builds the card queue on the host's phone from the basket, sets turn order, and flips the room
 * to `active`. Gameplay is local-first (CLAUDE.md section 3), so nothing else needs the network.
 */
export function startGame(room: Room, trashedCardIds: string[], opts2: { keepStatus?: boolean } = {}): boolean {
  if (!enoughPlayers(room)) return false;
  const plan = roomPlan(room);
  const { basket, coins: total } = plan;
  const wallet = useProfileStore.getState().profile?.coins ?? 0;
  // Picked decks and own cards cost nothing to play (D95). Only old per-card baskets still use a pot.
  const free = !!(plan.picks || plan.source);
  if (!(free ? plan.cards >= MIN_OWN_CARDS : isPotValid(total))) return false;
  if (!free && wallet + 1e-9 < total) return false;

  // Seat order from the lobby is the order they play.
  const players = playOrder(room);
  const opts = tableRules(room, trashedCardIds);
  const pool = plan.source ? sourceCards(plan.source) : plan.pool;
  const ids = free ? eligibleCards({ pool, ...opts }).map((c) => c.id) : [];
  const count = gameCards(Math.min(ids.length, MAX_CARDS), useSettingsStore.getState().gameLength);
  const queue = free
    ? buildPoolQueue({ pool, count, avoid: holdBack(ids, count, seenCards()), ...opts })
    : buildBasketQueue({ basket, ...opts }, buildLibrary());
  if (queue.cards.length === 0) return false;

  useGameStore.getState().initializeBasket(queue, plan.source || plan.picks ? 'barkada' : modeForBasket(basket));
  useGameStore.getState().fundPot(0);
  useGameStore.setState({
    turnRotation: {
      players: players.map((p) => ({ id: p.userId, name: p.displayName, avatarUrl: p.avatarUrl, turnOrder: p.turnOrder })),
      currentIndex: 0,
    },
  });
  // Online rooms get their status from the server (start_game), never from this phone.
  if (!opts2.keepStatus) rooms.update(room.code, (r) => ({ ...r, status: 'active' }));
  try { window.localStorage.setItem(LAST_ROOM_KEY, room.code); } catch { /* ignore */ }
  return true;
}
