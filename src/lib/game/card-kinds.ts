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

type AskCard = { cardType?: string; kind?: CardKind; everyone?: boolean; ask?: 'agree' | 'rather'; text?: string };

/** Whole-table votes: is it a side to take, or two things to choose between? A question mark is the fallback for rows without `ask`. */
export function askOf(card: AskCard): 'agree' | 'rather' | null {
  if (!card.everyone || card.kind !== 'vote') return null;
  return card.ask ?? (/\bor\b.*\?\s*$/i.test(card.text ?? '') ? 'rather' : 'agree');
}

/** The word on top of a card. Whole-table cards say how the table answers, so the text does not have to (D100). */
export function cardLabel(card: AskCard & { cardType: string }): string {
  const ask = askOf(card);
  if (ask) return ask === 'rather' ? 'Would you rather' : 'Agree or disagree';
  return card.everyone ? 'Everyone answers' : KIND_META[kindOf(card)].label;
}

/** What the vote countdown ends on. */
export function voteEnding(card: AskCard): { word: string; line: string } {
  const ask = askOf(card);
  if (ask === 'agree') return { word: 'Vote!', line: 'Thumbs up or down.' };
  if (ask === 'rather') return { word: 'Vote!', line: 'Say your pick.' };
  return { word: 'Point!', line: 'Everyone points at once.' };
}

/** "That many players" cards: true when the die asks for more people than are playing. Counting around the table still works. */
export const rollsPastTable = (text: string, roll: number, players: number): boolean =>
  players > 0 && roll > players && /that many players/i.test(text) && !/count that many/i.test(text);

/**
 * The line at the bottom of a card: what refusing (or failing) costs. Skipping is always free, so it is not here.
 * Truths can only be refused, everything else can also be failed. Non-drinking: refusing a truth costs a dare,
 * a dare costs a truth, anything else costs either. Whole-table cards let the person choose.
 */
export function penaltyLine(shots: number, nonDrinking: boolean, card?: { kind?: CardKind; cardType?: string; everyone?: boolean }): string {
  const k = card?.cardType ? kindOf({ cardType: card.cardType, kind: card.kind }) : undefined;
  const n = (one: string, many: string) => (shots === 1 ? one : `${shots} ${many}`);
  if (card?.everyone) return nonDrinking ? 'Refuse: truth or dare' : `Refuse: ${n('shot', 'shots')}, truth or dare`;
  const start = k === 'truth' ? 'Refuse:' : 'Fail or refuse:';
  if (!nonDrinking) return `${start} take ${n('a shot', 'shots')}`;
  if (k === 'truth') return `${start} do ${n('a dare', 'dares')}`;
  if (k === 'dare') return `${start} answer ${n('a truth', 'truths')}`;
  return `${start} truth or dare${shots > 1 ? `, ${shots} times` : ''}`;
}
