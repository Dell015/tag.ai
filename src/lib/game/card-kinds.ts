/**
 * Card kinds: how a card is played. A truth is answered, a dare is done, and the rest bring
 * their own tool (dice, coin, bottle, wheel, timer, vote) so nobody has to find one.
 * Each kind has its own colour, set in globals.css through data-kind.
 */
export type CardKind = 'truth' | 'dare' | 'dice' | 'coin' | 'bottle' | 'wheel' | 'timer' | 'vote' | 'rule';

export interface CardTool {
  /** Dice: how many dice to roll. */
  dice?: 1 | 2;
  /** Wheel: what is on it. */
  labels?: string[];
  /** Timer: seconds to count down. */
  seconds?: number;
  /** Rule and wild cards: which tool they use (dice, coin, bottle or wheel). */
  via?: CardKind;
}

export const KIND_META: Record<CardKind, { label: string; tool: boolean; blurb: string }> = {
  truth: { label: 'Truth', tool: false, blurb: 'Answer out loud' },
  dare: { label: 'Dare', tool: false, blurb: 'Do it' },
  dice: { label: 'Dice', tool: true, blurb: 'Roll and follow the number' },
  coin: { label: 'Coin', tool: true, blurb: 'Heads or tails decides' },
  bottle: { label: 'Bottle', tool: true, blurb: 'The bottle picks a player' },
  wheel: { label: 'Wheel', tool: true, blurb: 'Spin for a fate' },
  timer: { label: 'Timer', tool: true, blurb: 'Beat the clock' },
  vote: { label: 'Vote', tool: true, blurb: 'Everyone points at once' },
  rule: { label: 'Rule', tool: false, blurb: 'Holds until the next wild card' },
};

/** The kind of a card. Older cards have none: questions are truths, actions are dares. */
export function kindOf(card: { cardType: string; kind?: CardKind }): CardKind {
  return card.kind ?? (card.cardType === 'action' ? 'dare' : 'truth');
}

/**
 * Text with drink words swapped for the table's wording:
 * {drink} = drink / do a dare, {shot} = a shot / a dare, {shots} = shots / dares.
 * Non-drinking mode turns every drink into a dare the group picks (D92), so nothing is left vague.
 */
export const fillDrink = (text: string, nonDrinking: boolean): string =>
  text.replace(/\{drink\}/g, nonDrinking ? 'do a dare' : 'drink').replace(/\{shots\}/g, nonDrinking ? 'dares' : 'shots').replace(/\{shot\}/g, nonDrinking ? 'a dare' : 'a shot');

/**
 * Shots for failing or refusing a card. A card can set its own; otherwise a truth costs 1,
 * a dare 1 (2 from intensity 4), and every other kind 1. Wild cards set theirs (2 or 3).
 */
export function penaltyFor(card: { cardType: string; kind?: CardKind; intensity: number; penalty?: number }): number {
  if (card.penalty) return card.penalty;
  if (kindOf(card) === 'dare' && card.intensity >= 4) return 2;
  return 1;
}

/**
 * The consequence line at the bottom of a card, after "Fail or refuse:".
 * Non-drinking: refusing a truth costs a dare, refusing a dare costs a truth, anything else costs either,
 * and the group picks it. Whole-table cards (everyone) let the person choose: drink, truth or dare.
 */
export function penaltyText(shots: number, nonDrinking: boolean, card?: { kind?: CardKind; cardType?: string; everyone?: boolean }): string {
  const k = card?.cardType ? kindOf({ cardType: card.cardType, kind: card.kind }) : undefined;
  const n = (one: string, many: string) => (shots === 1 ? one : `${shots} ${many}`);
  if (card?.everyone) return nonDrinking ? 'answer a truth or do a dare, your pick' : `take ${n('a shot', 'shots')}, or answer a truth or do a dare, your pick`;
  if (!nonDrinking) return `take ${n('a shot', 'shots')}`;
  if (k === 'truth') return `do ${n('a dare', 'dares')} the group picks`;
  if (k === 'dare') return `answer ${n('a truth', 'truths')} the group picks`;
  return `answer a truth or do a dare the group picks${shots > 1 ? `, ${shots} times` : ''}`;
}
