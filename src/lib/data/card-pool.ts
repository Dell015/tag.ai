import { CURATED_CARDS } from '@/lib/data/cards';
import { SOCIAL_CARDS } from '@/lib/data/social-cards';
import { ADULT_CARDS } from '@/lib/data/adult-cards';
import { TOOL_CARDS, ADULT_TOOL_CARDS } from '@/lib/data/tool-cards';
import { TOPIC_CARDS } from '@/lib/data/topic-cards';
import { JOINED_CARDS, ONLY_CARDS } from '@/lib/data/only-cards';
import { RETIRED_CARD_IDS } from '@/lib/data/retired-cards';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import { getRemoteContent } from '@/lib/data/remote-content';
import { savedCards } from '@/lib/data/saved-cards';

/** The cards that ship with the app, minus the retired ones. Used while signed out or offline. */
const BUNDLED: QueuedCard[] = [...CURATED_CARDS, ...TOOL_CARDS, ...SOCIAL_CARDS, ...TOPIC_CARDS, ...ADULT_CARDS, ...ADULT_TOOL_CARDS, ...JOINED_CARDS, ...ONLY_CARDS]
  .filter((c) => !RETIRED_CARD_IDS.has(c.id));
const BUNDLED_IDS = new Set(BUNDLED.map((c) => c.id));

/** Cards from the database that this version of the app does not ship. They are saved on the phone for offline games. */
export const notBundled = (cards: QueuedCard[]): QueuedCard[] => cards.filter((c) => !BUNDLED_IDS.has(c.id) && !RETIRED_CARD_IDS.has(c.id));

let own: { extra: QueuedCard[]; all: QueuedCard[]; clean: QueuedCard[] } | null = null;
/** What is on the phone: the shipped cards and the saved ones. Built again only when the saved ones change. */
function onPhone() {
  const extra = savedCards();
  if (own?.extra !== extra) { const all = [...BUNDLED, ...notBundled(extra)]; own = { extra, all, clean: all.filter((c) => !c.adult) }; }
  return own;
}

/** Single place that decides which cards exist for a player, so 18+ content can never leak when it is off. */
export function libraryCards(adult: boolean): QueuedCard[] {
  const remote = getRemoteContent();
  if (remote) return adult ? remote.cards : remote.cards.filter((c) => !c.adult);
  const mine = onPhone();
  return adult ? mine.all : mine.clean;
}

/** Finds a library card by id. 18+ cards are not found while the setting is off. */
export function findCard(id: string, adult: boolean): QueuedCard | undefined {
  return libraryCards(adult).find((c) => c.id === id);
}
