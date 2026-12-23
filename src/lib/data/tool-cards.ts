import type { QueuedCard } from '@/lib/game/escalation-engine';
import type { CardKind, CardTool } from '@/lib/game/card-kinds';
import type { CardCategory } from '@/types/game';

/**
 * Cards that bring their own tool (dice, coin, bottle, wheel, timer, vote) and rule cards. The card shows
 * the tool and the result, so the table just follows it. {drink} becomes "do a dare" at
 * non-drinking tables. These are all dares, so Dares focus and the Dare timer rules fit them.
 */
interface Row {
  kind: CardKind; text: string; intensity: number; tool?: CardTool; outcomes?: string[];
  category?: CardCategory; adult?: boolean; people?: { min: number; max: number | null };
  /** The whole table answers (D91). */
  everyone?: boolean;
  /** Rule cards: the short line shown while the rule is on. */
  rule?: string;
  penalty?: number;
  /** Extra comfort filter tags, added to 'games' so a table can skip the card (politics, money...). */
  topics?: string[];
}

const ROWS: Row[] = [
  // Dice: one die, and the number rolled is the rule (D93)
  { kind: 'dice', intensity: 3, text: 'Roll the die. That many players {drink}, starting on your left.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'dice', intensity: 2, text: 'Roll the die. Name that many brands of instant noodles in 10 seconds. Miss one and {drink}.', tool: { dice: 1 } },
  { kind: 'dice', intensity: 4, text: 'Roll the die. Pick that many players. Each one asks you a question, and you answer all of them.', tool: { dice: 1 }, people: { min: 3, max: null } },
  // Dice, the number is the rule
  { kind: 'dice', intensity: 3, text: 'Roll the die and count that many players clockwise from you. That player must {drink}.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'dice', intensity: 3, text: 'Roll the die. Name that many Filipino teleserye. Miss one and {drink}.', tool: { dice: 1 } },
  { kind: 'dice', intensity: 1, text: 'Roll the die. Make that many funny faces in a row.', tool: { dice: 1 } },
  { kind: 'dice', intensity: 1, text: 'Roll the die. Say that many things you are grateful for tonight.', tool: { dice: 1 }, category: 'memories' },
  { kind: 'dice', intensity: 3, text: 'Roll the die. Ask that many players one question each. Honest answers only.', tool: { dice: 1 }, people: { min: 3, max: null } },

  // Coin, heads then tails
  { kind: 'coin', intensity: 2, text: 'Flip the coin for yourself. Keep it light.', outcomes: ['Heads: a truth. The group asks you.', 'Tails: a dare. The group picks it.'] },
  { kind: 'dare', intensity: 2, text: 'Give every player a compliment. Skip anyone and {drink}.' },
  { kind: 'coin', intensity: 3, text: 'Pick any player and flip the coin for them.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 3, text: 'Flip the coin for the player on your right.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'dare', intensity: 1, text: 'Do your best animal sound, then tell a joke. If nobody laughs, {drink}.' },
  { kind: 'coin', intensity: 3, text: 'Flip the coin for the player on your left.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 4, text: 'Flip the coin for yourself. No holding back.', outcomes: ['Heads: a truth. The group asks you.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 4, text: 'Flip the coin for the player sitting across from you.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'], people: { min: 4, max: null } },

  // Bottle, picks a player
  { kind: 'bottle', intensity: 1, text: 'Spin the bottle. Say one thing you like about the player it lands on.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 2, text: 'Spin the bottle. The player it lands on tells a story from their childhood.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 2, text: 'Spin the bottle. The player it lands on picks the next song or topic.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 3, text: 'Spin the bottle. The player it lands on must {drink}.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 3, text: 'Spin the bottle. Give the player it lands on a dare. They can {drink} instead.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. You ask the player it lands on one question. They must answer honestly.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. Give the player it lands on a nickname for tonight. It sticks until the end.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 5, text: 'Spin the bottle. You and the player it lands on both tell your most embarrassing moment this year.', people: { min: 3, max: null } },

  // Wheel
  { kind: 'wheel', intensity: 1, text: 'Spin the wheel and do what it says.', tool: { labels: ['Funny face', 'Tell a joke', 'Animal sound', 'Spin again', 'High five', 'Free pass'] } },
  { kind: 'wheel', intensity: 2, text: 'Spin the wheel. It decides.', tool: { labels: ['Sing', 'Speak in rhymes', 'Joke', 'Impression', 'Pass', 'Cheers'] } },
  { kind: 'wheel', intensity: 3, text: 'Spin the wheel. You do the one it lands on.', tool: { labels: ['Truth: the group asks', 'Dare: the group picks', '{drink}', 'Swap seats', 'Free pass', 'Compliment a player'] } },
  { kind: 'wheel', intensity: 3, text: 'Spin the wheel. No skipping.', tool: { labels: ['Tell a secret', 'Imitate a player', 'Sing a line', 'Tongue twister', 'Sing an ad jingle', 'Free pass'] } },
  { kind: 'wheel', intensity: 4, text: 'Spin the wheel. Brace yourself.', tool: { labels: ['{drink} twice', 'Truth', 'Dare', 'Pick someone to {drink}', 'Free pass', 'Everyone {drink}'] } },
  { kind: 'wheel', intensity: 5, text: 'Spin the wheel. Last chance to look brave.', tool: { labels: ['Truth: biggest regret', 'Dare: the group picks', '{drink} twice', 'Pick two players to {drink}', 'Free pass', 'Everyone {drink}'] } },

  // Timer
  { kind: 'timer', intensity: 1, text: 'You have 30 seconds. Name as many Filipino foods as you can.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 1, text: 'You have 20 seconds. Say the alphabet backwards.', tool: { seconds: 20 } },
  { kind: 'timer', intensity: 1, text: 'You have 30 seconds. Name as many provinces as you can.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 2, text: 'You have 60 seconds. Tell the funniest story you know. The group decides if it was worth it.', tool: { seconds: 60 } },
  { kind: 'timer', intensity: 2, text: 'You have 30 seconds. Name as many Filipino movies as you can. Stuck means {drink}.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 2, text: 'You have 30 seconds. Act out a movie with no talking. The group guesses.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 3, text: 'You have 30 seconds. Do your best impression of a famous Filipino. The group guesses who.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 3, text: 'You have 60 seconds. Everyone else fires questions at you. Answer fast or {drink}.', tool: { seconds: 60 }, people: { min: 3, max: null } },
  { kind: 'timer', intensity: 4, text: 'You have 30 seconds. Say something kind and something petty about the player on your left.', tool: { seconds: 30 } },
  { kind: 'timer', intensity: 5, text: 'You have 60 seconds. Confess something you have never told this group. Stay silent and {drink}.', tool: { seconds: 60 }, category: 'confessions' },

  // Vote, everyone points at once
  { kind: 'vote', intensity: 1, text: 'Who here has the best laugh? Count down and point. The winner picks someone to {drink}.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 2, text: 'Who here would win a singing contest? The winner picks someone to {drink}.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 2, text: 'Who here is most likely to be late to their own wedding? Most votes: {drink}.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 2, text: 'Who here is the best cook? The winner picks a player to {drink}.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 3, text: 'Who here is most likely to forget a friend\'s birthday? Most votes: {drink}.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 3, text: 'Who here is most likely to text their ex tonight? Most votes: {drink}.', tool: { seconds: 3 }, topics: ['past_relationships'] },
  { kind: 'vote', intensity: 4, text: 'Who here would last longest in a zombie apocalypse? The winner gives a dare.', tool: { seconds: 3 } },
  { kind: 'vote', intensity: 4, text: 'Who here is most likely to start a business and fail? Most votes: {drink}.', tool: { seconds: 3 } },

  // The tool decides the penalty, so the card invents itself on the spot
  { kind: 'dice', intensity: 3, text: 'Roll the die. For that many turns, no English. Slip and {drink}.', tool: { dice: 1 } },
  { kind: 'dice', intensity: 3, text: 'Roll the die. Count that many players to your right. You both {drink}.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'dice', intensity: 2, text: 'Roll the die. That many players must say one thing they like about you.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'dice', intensity: 4, text: 'Roll the die. That many players tell you one honest thing they have never said to you.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'coin', intensity: 3, text: 'Flip the coin for the youngest player here.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 3, text: 'Flip the coin for the oldest player here.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 2, text: 'Flip the coin for whoever arrived last tonight.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'wheel', intensity: 3, text: 'Spin the wheel for your penalty.', tool: { labels: ['Take {shot}', 'Take 2 {shots}', 'Take 3 {shots}', 'Give 2 {shots}', 'Safe', 'Everyone takes {shot}'] } },
  { kind: 'wheel', intensity: 4, text: 'Spin the wheel. The group decides what you do for the result.', tool: { labels: ['Truth', 'Dare', 'Sing', 'Impression', 'Joke', 'Free pass'] } },
  { kind: 'bottle', intensity: 3, text: 'Spin the bottle. The player it lands on takes 2 {shots}.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. The player it lands on takes {shot} and picks who takes the next one.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 2, text: 'Spin the bottle. The player it lands on gives you a compliment, and you give one back.', people: { min: 3, max: null } },
  { kind: 'vote', intensity: 3, text: 'Who here would survive longest without their phone? Everyone else votes. The winner gives out 2 {shots}.', tool: { seconds: 3 } },
  { kind: 'timer', intensity: 3, text: 'You have 30 seconds. Name as many things as you can that start with the letter the player on your left picks. Every miss is {shot}.', tool: { seconds: 30 } },

  // Rule cards that make their rule on the spot with a tool
  { kind: 'rule', intensity: 3, text: 'Roll the die. Your number sets the rule until the next wild card.', tool: { via: 'dice', dice: 1 },
    outcomes: ['No names. Say one and take {shot}.', 'No pointing. Point and take {shot}.', 'Use only your left hand. Slip and take {shot}.', 'Whisper only. Get loud and take {shot}.', 'Say "po" after every sentence. Forget and take {shot}.', 'Phones down. Touch one and take 2 {shots}.'] },
  { kind: 'rule', intensity: 3, text: 'Flip the coin. It sets the rule until the next wild card.', tool: { via: 'coin' },
    outcomes: ['Heads: all {shots} are doubled.', 'Tails: no {shots} at all. Whoever fails a card does a dare instead.'] },
  { kind: 'rule', intensity: 4, text: 'Spin the wheel. The rule it lands on holds until the next wild card.', tool: { via: 'wheel', labels: ['All {shots} are doubled.', 'No swearing. Swear and take {shot}.', 'Questions only. Slip and take {shot}.', 'No yes or no. Slip and take {shot}.', 'Say cheers before you read your card. Forget and you {drink}.', 'Compliment first. Forget and take {shot}.'] } },

  // Rules: they hold until the next wild card, and the app keeps the rule on screen meanwhile.
  { kind: 'rule', intensity: 4, text: 'Every penalty is doubled until the next wild card.', rule: 'Every penalty is doubled' },
  { kind: 'rule', intensity: 2, text: 'Speak only one language that everybody agrees on until the next wild card. Whoever slips takes {shot}.', rule: 'One language only. Slip and take {shot}' },
  { kind: 'rule', intensity: 2, text: 'Nobody says anyone\'s name until the next wild card. Whoever does takes {shot}.', rule: 'No names. Say one and take {shot}' },
  { kind: 'rule', intensity: 3, text: 'Everyone talks in questions only until the next wild card. Whoever answers with a statement takes {shot}.', rule: 'Questions only. Slip and take {shot}' },
  { kind: 'rule', intensity: 1, text: 'Nobody points with a finger until the next wild card. Whoever points takes {shot}.', rule: 'No pointing. Point and take {shot}' },
  { kind: 'rule', intensity: 1, text: 'Everyone uses only their left hand until the next wild card. Wrong hand and you take {shot}.', rule: 'Left hand only. Slip and take {shot}' },
  { kind: 'rule', intensity: 2, text: 'End every sentence with "po" until the next wild card. Forget and take {shot}.', rule: 'Say "po" after every sentence' },
  { kind: 'rule', intensity: 2, text: 'No swearing until the next wild card. Whoever swears takes {shot}.', rule: 'No swearing. Swear and take {shot}' },
  { kind: 'rule', intensity: 2, text: 'Nobody says "yes" or "no" until the next wild card. Whoever does takes {shot}.', rule: 'No yes or no. Slip and take {shot}' },
  { kind: 'rule', intensity: 1, text: 'Everyone whispers until the next wild card. Whoever speaks loudly takes {shot}.', rule: 'Whisper only. Get loud and take {shot}' },
  { kind: 'rule', intensity: 1, text: 'Point at the next player before you pass the phone, until the next wild card. Forget and you {drink}.', rule: 'Point at the next player before you pass' },
  { kind: 'rule', intensity: 3, text: 'Compliment the player on your right before you answer anything until the next wild card. Forget and take {shot}.', rule: 'Compliment first. Forget and take {shot}' },
  { kind: 'rule', intensity: 4, text: 'Nobody touches their phone until the next wild card. Whoever does takes 2 {shots}.', rule: 'Phones down. Touch one and take 2 {shots}', penalty: 2 },
  { kind: 'rule', intensity: 5, text: 'Until the next wild card, the player whose turn it is chooses who takes the penalty on their card.', rule: 'The reader picks who pays' },

  // Think hard and debate (2026-12-17). Debates make the table pick sides; the rest are about life and the future.
  { kind: 'timer', intensity: 3, category: 'controversial', text: 'No savings by 30 means you made bad choices. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.', tool: { seconds: 30 }, people: { min: 3, max: null }, topics: ['money'] },
  { kind: 'timer', intensity: 3, category: 'controversial', text: 'It\'s better to be single than to settle. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.', tool: { seconds: 30 }, people: { min: 3, max: null }, topics: ['relationships'] },
  { kind: 'timer', intensity: 3, category: 'controversial', text: 'You don\'t need a college degree to succeed. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.', tool: { seconds: 30 }, people: { min: 3, max: null }, topics: ['career'] },
  { kind: 'timer', intensity: 3, category: 'controversial', text: 'Married couples shouldn\'t live with their parents. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.', tool: { seconds: 30 }, people: { min: 3, max: null }, topics: ['family'] },
  { kind: 'vote', intensity: 3, category: 'controversial', text: 'Career matters more than marriage.', tool: { seconds: 3 }, topics: ['career', 'relationships'], everyone: true },
  { kind: 'vote', intensity: 3, category: 'controversial', text: 'Being kind matters more than being smart.', tool: { seconds: 3 }, topics: ['values'], everyone: true },
  { kind: 'vote', intensity: 3, category: 'controversial', text: 'Life in the province beats life in Manila.', tool: { seconds: 3 }, topics: ['lifestyle'], everyone: true },
  { kind: 'vote', intensity: 3, category: 'controversial', text: 'Social media is ruining relationships.', tool: { seconds: 3 }, topics: ['social_media', 'relationships'], everyone: true },
  { kind: 'truth', intensity: 3, category: 'deep_philosophical', text: 'What is the best thing that could happen to you in the next 10 years?', topics: ['future'], everyone: true },
  { kind: 'timer', intensity: 3, category: 'deep_philosophical', text: 'You have 30 seconds to think. What is one thing you will change starting tomorrow?', tool: { seconds: 30 }, topics: ['self_awareness'] },
  { kind: 'dice', intensity: 3, category: 'deep_philosophical', text: 'Roll the die. Name that many things you want to have done in 10 years.', tool: { dice: 1 }, topics: ['future'] },
  { kind: 'bottle', intensity: 3, category: 'deep_philosophical', text: 'Spin the bottle. Tell the player it lands on where you see them in 10 years.', people: { min: 3, max: null }, topics: ['future', 'friends'] },
  { kind: 'rule', intensity: 2, text: 'Give a reason for every answer until the next wild card. No "because", take {shot}.', rule: 'Give a reason for every answer. Slip and take {shot}' },

  // 18+ (drawn only from the Adult deck and Chaos). Frank and sexual in theme, never graphic.
  { kind: 'coin', intensity: 4, adult: true, text: 'Spicy coin, and it is your turn. Whatever lands stays 18+.', outcomes: ['Heads: an 18+ truth. The group asks you.', 'Tails: an 18+ dare. The group picks it.'], topics: ['sexual_content'] },
  { kind: 'dice', intensity: 4, adult: true, text: 'Roll the die. That many players ask you one 18+ question each.', tool: { dice: 1 }, people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'bottle', intensity: 4, adult: true, text: 'Spin the bottle. Tell the player it lands on what you noticed first about them. Keep it kind.', people: { min: 3, max: null } },
  { kind: 'vote', intensity: 4, adult: true, text: 'Who here is the best flirt? The winner picks someone to {drink}.', tool: { seconds: 3 }, topics: ['sexual_content'] },
  { kind: 'wheel', intensity: 5, adult: true, text: 'Spin the wheel. Things are about to get personal.', tool: { labels: ['Truth: your last kiss', 'Dare: flirt for 10 seconds', 'Take 2 {shots}', 'Compliment a player', 'Free pass', 'Everyone takes {shot}'] }, topics: ['sexual_content'] },
  { kind: 'timer', intensity: 4, adult: true, text: 'You have 30 seconds. Describe your perfect date with no filler words. Slip up and {drink}.', tool: { seconds: 30 } },
  { kind: 'dice', intensity: 5, adult: true, text: 'Roll the die. Name that many places you have kissed someone. Fall short and {drink}.', tool: { dice: 1 }, topics: ['sexual_content'] },
  { kind: 'dice', intensity: 4, adult: true, text: 'Roll the die. That many players share their worst pickup line.', tool: { dice: 1 }, people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'coin', intensity: 5, adult: true, text: 'Choose someone here for a spicy coin flip. Whatever lands stays 18+.', outcomes: ['Heads: an 18+ truth. The group asks them.', 'Tails: an 18+ dare. The group picks it.'], topics: ['sexual_content'] },
  { kind: 'coin', intensity: 4, adult: true, text: 'Spicy coin for whoever sits on your left. Keep it 18+.', outcomes: ['Heads: an 18+ truth. The group asks them.', 'Tails: an 18+ dare. The group picks it.'], topics: ['sexual_content'] },
  { kind: 'bottle', intensity: 5, adult: true, text: 'Spin the bottle. Ask the player it lands on any bedroom question. They answer or take 2 {shots}.', people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'bottle', intensity: 5, adult: true, text: 'Spin the bottle. You and the player it lands on both say how many people you have slept with, or take 2 {shots} each.', people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'bottle', intensity: 4, adult: true, text: 'Spin the bottle. The player it lands on says who in this room they would kiss.', people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'wheel', intensity: 5, adult: true, text: 'Spin the wheel. It decides how personal you get.', tool: { labels: ['Your wildest hookup', 'Your biggest turn-on', 'Your type in bed', 'Take 2 {shots}', 'Who here you would kiss', 'Free pass'] }, topics: ['sexual_content'] },
  { kind: 'vote', intensity: 5, adult: true, text: 'Who here is the wildest in bed? Most votes answers one question from the group.', tool: { seconds: 3 }, people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'vote', intensity: 4, adult: true, text: 'Who here has the most experience? They pick someone to {drink}.', tool: { seconds: 3 }, people: { min: 3, max: null }, topics: ['sexual_content'] },
  { kind: 'wheel', intensity: 4, adult: true, text: 'Spin the wheel. It picks a part of your history.', tool: { labels: ['Your best ex', 'Your worst ex', 'Your longest relationship', 'Your last kiss', 'Take 2 {shots}', 'Free pass'] }, topics: ['sexual_content', 'past_relationships'] },
  { kind: 'wheel', intensity: 4, adult: true, text: 'Spin the wheel. It picks a preference to confess.', tool: { labels: ['Your type', 'Lights on or off', 'Lead or be led', 'A turn-off', 'A turn-on', 'Free pass'] }, topics: ['sexual_content'] },
  { kind: 'coin', intensity: 4, adult: true, text: 'The person on your right gets a spicy coin flip. Keep it 18+.', outcomes: ['Heads: an 18+ truth. The group asks them.', 'Tails: an 18+ dare. The group picks it.'], topics: ['sexual_content'] },
  { kind: 'timer', intensity: 5, adult: true, text: 'You have 30 seconds. Tell your best hookup story with no names. Stop early and take 2 {shots}.', tool: { seconds: 30 }, topics: ['sexual_content'] },
];

const make = (r: Row, i: number): QueuedCard => ({
  id: `${r.adult ? 'play-adult' : 'play'}-${String(i + 1).padStart(3, '0')}`,
  text: r.text, cardType: 'action', intensity: r.intensity, category: r.category ?? 'dares',
  topics: [r.adult ? 'adult' : 'games', ...(r.topics ?? [])], kind: r.kind, tool: r.tool, outcomes: r.outcomes, adult: r.adult, people: r.people, rule: r.rule, penalty: r.penalty, ...(r.everyone ? { everyone: true } : {}),
});

export const TOOL_CARDS: QueuedCard[] = ROWS.filter((r) => !r.adult).map(make);
export const ADULT_TOOL_CARDS: QueuedCard[] = ROWS.filter((r) => r.adult).map(make);
