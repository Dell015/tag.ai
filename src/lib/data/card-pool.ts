import { CURATED_CARDS } from '@/lib/data/cards';
import { SOCIAL_CARDS } from '@/lib/data/social-cards';
import { ADULT_CARDS } from '@/lib/data/adult-cards';
import { TOOL_CARDS, ADULT_TOOL_CARDS } from '@/lib/data/tool-cards';
import { TOPIC_CARDS } from '@/lib/data/topic-cards';
import { JOINED_CARDS, ONLY_CARDS } from '@/lib/data/only-cards';
import { RETIRED_CARD_IDS } from '@/lib/data/retired-cards';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import { getRemoteContent } from '@/lib/data/remote-content';

/** The cards that ship with the app, minus the retired ones. Used while signed out or offline. */
const BUNDLED: QueuedCard[] = [...CURATED_CARDS, ...TOOL_CARDS, ...SOCIAL_CARDS, ...TOPIC_CARDS, ...ADULT_CARDS, ...ADULT_TOOL_CARDS, ...JOINED_CARDS, ...ONLY_CARDS]
  .filter((c) => !RETIRED_CARD_IDS.has(c.id));
const BUNDLED_CLEAN = BUNDLED.filter((c) => !c.adult);

/** Single place that decides which cards exist for a player, so 18+ content can never leak when it is off. */
export function libraryCards(adult: boolean): QueuedCard[] {
  const remote = getRemoteContent();
  if (remote) return adult ? remote.cards : remote.cards.filter((c) => !c.adult);
  return adult ? BUNDLED : BUNDLED_CLEAN;
}

/** Finds a library card by id. 18+ cards are not found while the setting is off. */
export function findCard(id: string, adult: boolean): QueuedCard | undefined {
  return libraryCards(adult).find((c) => c.id === id);
}
