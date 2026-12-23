import type { QueuedCard } from '@/lib/game/escalation-engine';
import type { CardKind, CardTool } from '@/lib/game/card-kinds';
import type { CardCategory } from '@/types/game';

/**
 * Questions people ask each other online, answered at the table. People love to question themselves, imagine a
 * made-up situation, compare the best and worst experiences, list what is most inconvenient, gossip and confess.
 * Written in Taglish the way they are asked on social media. There is no separate deck: each card lands in the
 * decks its category and heat fit (see lib/game/decks.ts), and carries the `social_media` topic so a table can skip them.
 * Rules for the writing are in docs/CARD_GUIDE.md.
 */
type Q = [string, number, CardCategory, string[]?];

/** Truths: questions to answer. */
const TRUTHS: Q[] = [
  // Asking yourself
  ['What did you buy that you will never, ever buy again?', 1, 'memories', ['money']],
  ['What do you do when you\'re burned out?', 2, 'deep_philosophical', ['mental_health']],
  ['Do you talk to yourself when you cook or when you\'re alone?', 2, 'confessions'],
  ['What skill outside your course or job is worth learning?', 2, 'hot_takes', ['career']],
  ['What is expensive and "premium" but not actually good?', 2, 'hot_takes', ['money']],
  ['What do people always get wrong about your course or job?', 2, 'hot_takes'],
  ['What is the brutal truth about job hunting that nobody tells you?', 2, 'hot_takes', ['career']],
  ['What life lesson did you learn this year?', 1, 'memories'],
  ['What do you like to mix or pair with alcohol?', 3, 'hot_takes'],
  ['What is one thing you did that really moved your life forward?', 1, 'memories'],
  ['What do you need to hear right now?', 2, 'deep_philosophical'],
  ['Naku, important question: what food tastes better the next day?', 2, 'hot_takes'],
  ['What did you buy without checking reviews that turned out great?', 1, 'memories', ['money']],
  ['What do you do when school or work has drained you?', 1, 'memories', ['work']],
  ['How do you get angry in a healthy way?', 2, 'deep_philosophical'],
  ['What is easy for other people but hard for you?', 2, 'deep_philosophical'],
  ['What is a quiet sign that someone is really smart?', 2, 'hot_takes'],
  ['What hard truth did you learn this year?', 2, 'deep_philosophical'],
  ['What is a bad habit of yours that you already know about?', 3, 'confessions'],
  ['What is the hardest truth about life to accept?', 3, 'deep_philosophical'],
  ['Have you ever felt like the odd one out? When?', 2, 'deep_philosophical'],
  ['What is your best hygiene tip? Sige, share it.', 2, 'hot_takes'],
  ['Do you believe that what is meant for you will come to you?', 2, 'deep_philosophical'],
  ['What moment in your life made you believe in God?', 3, 'deep_philosophical', ['religion']],
  ['What is your biggest regret this year?', 3, 'confessions'],
  ['What do you do alone that you would never admit?', 4, 'confessions'],
  ['What secret do you want to tell but can\'t yet?', 4, 'confessions'],
  ['When did you last cry, and why?', 3, 'deep_philosophical', ['mental_health']],
  ['What is the biggest lie you told your parents?', 4, 'confessions', ['family']],
  ['What are you still hiding from your family?', 4, 'confessions', ['family']],
  ['What is the wildest thing you did while drunk? Grabe, details please.', 3, 'memories'],
  // Love and exes
  ['Do you delete photos with an ex even after a good breakup? Why or why not?', 3, 'relationships', ['past_relationships']],
  ['Where did you fall short in your last relationship?', 4, 'relationships', ['past_relationships']],
  ['Who was more at fault with your ex, you or them?', 4, 'relationships', ['past_relationships']],
  ['Why do you think people stay in relationships that drain them?', 3, 'relationships'],
  ['What is your unpopular opinion about romance?', 3, 'controversial', ['relationships']],
  ['What is the clearest sign that a couple won\'t last?', 3, 'relationships'],
  ['What is your own red flag in relationships?', 3, 'relationships'],
  ['What is the most toxic thing you did to an ex?', 4, 'confessions', ['past_relationships']],
  ['Have you ever ghosted someone? Uy, be honest. Why?', 3, 'relationships'],
  ['What do you do when you like someone who doesn\'t like you back?', 3, 'relationships'],
  ['What is the worst date you have been on?', 2, 'memories', ['past_relationships']],
  ['What is the hardest part of being single?', 2, 'relationships'],
  ['What is the hardest part of being in a relationship?', 2, 'relationships'],
  // Imagine
  ['Someone gives you a million pesos to start a business. What do you build?', 1, 'hypotheticals', ['money']],
  ['You wake up a billionaire. What do you buy first, and why?', 1, 'hypotheticals', ['money']],
  ['If you could go back to one day in your life, which one?', 2, 'hypotheticals'],
  ['If you could erase one memory, what would it be?', 3, 'hypotheticals'],
  ['If you had one week to live, what would you do first?', 3, 'hypotheticals', ['death']],
  ['If you swapped lives with someone here for a day, who and why?', 2, 'hypotheticals'],
  ['If you could read one person\'s mind right now, whose, and what do you want to know?', 4, 'hypotheticals'],
  ['Would you leave social media for a year for a million pesos?', 2, 'hypotheticals', ['money']],
  // Best and worst
  ['What is the worst job or side job you have had?', 1, 'memories', ['work']],
  ['What is the best thing you have ever eaten? Sarap, right?', 1, 'memories'],
  ['What is the worst trip you have been on?', 1, 'memories'],
  ['What is the scariest thing that has happened to you?', 2, 'memories', ['fears']],
  ['What is the worst gift you have received, and what did you do with it?', 1, 'memories'],
  ['What was your unluckiest moment this year? Malas!', 2, 'memories'],
  ['What is the most embarrassing thing that happened to you in front of a crowd?', 2, 'memories'],
  // Inconvenient and annoying
  ['What is the most annoying thing about riding a jeep or the MRT?', 2, 'hot_takes'],
  ['What is the most annoying habit of someone you\'ve lived with?', 2, 'roasts'],
  ['What is the most annoying part of being an adult that nobody warned you about?', 2, 'hot_takes'],
  ['What kind of person would you hate to travel with?', 2, 'roasts'],
  ['What is the hardest thing to put up with in the Philippines?', 2, 'hot_takes'],
  ['Which college course is secretly not worth it?', 3, 'controversial', ['career']],
  ['What screams "trying to look rich" in the Philippines?', 2, 'roasts'],
  ['What is the weirdest first name you have come across?', 2, 'hot_takes'],
  ['What free thing in the Philippines should everyone take advantage of?', 2, 'hot_takes'],
  // Gossip
  ['What is the craziest gossip you\'ve heard about a celebrity? No names.', 3, 'confessions'],
  ['What is the biggest gossip about this group that they don\'t know yet?', 4, 'confessions'],
  ['Who is the biggest gossip in your group, and what is their latest story?', 3, 'roasts'],
  ['What high school gossip turned out to be true?', 2, 'memories'],
  ['What gossip about you do you want to correct?', 3, 'confessions'],
  ['What do you swear you saw, but have no proof of?', 2, 'memories'],
  // Confessing
  ['What is the worst thing you have done that you have told no one?', 5, 'confessions'],
  ['What have you stolen, even something small, that nobody knows about?', 4, 'confessions'],
  ['What is the biggest lie you told a friend?', 4, 'confessions'],
  ['Who do you regret hurting?', 4, 'deep_philosophical'],
  ['What sorry have you still not said?', 4, 'deep_philosophical'],
  ['What big favor have you never paid back?', 3, 'deep_philosophical', ['family']],
];

/** Dares: things to do. */
const DARES: Q[] = [
  ['Tell the player on your right something you always wanted to say but never did.', 4, 'dares'],
  ['Share some gossip in 20 seconds. No names.', 3, 'dares'],
  ['Act out your worst first impression with someone new. The group rates it.', 2, 'dares'],
  ['Give a 20 second speech about the best thing that happened to you this year.', 2, 'dares'],
  ['Tell the player on your left a hard truth. They have to say thank you.', 5, 'dares'],
  ['Tell the group your biggest regret in 30 seconds. No filter.', 4, 'dares'],
  ['Confess something this group doesn\'t know. If you have nothing, take 2 {shots}.', 4, 'dares'],
  ['Rate each player as a friend from 1 to 10 and say why.', 4, 'dares'],
  ['Copy the biggest gossip in the group while they tell a story.', 3, 'dares'],
  ['Tell the player on your right your first impression of them. Hala, no filter.', 4, 'dares'],
];

interface Tool {
  kind: CardKind; text: string; intensity: number; tool?: CardTool; outcomes?: string[]; rule?: string;
  people?: { min: number; max: number | null }; topics?: string[];
}

/** Cards that bring their own tool, and rules. */
const TOOLS: Tool[] = [
  { kind: 'dice', intensity: 3, text: 'Roll the die. Answer that many questions from the group.', tool: { dice: 1 } },
  { kind: 'dice', intensity: 5, text: 'Roll the die. That many players share something they\'ve been hiding.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'coin', intensity: 4, text: 'Flip the coin for yourself.', outcomes: ['Heads: a truth. The group asks you.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 3, text: 'Flip the coin for the player on your left. No excuses.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'coin', intensity: 3, text: 'Pick a player you want to know better. Flip the coin for them.', outcomes: ['Heads: a truth. The group asks them.', 'Tails: a dare. The group picks it.'] },
  { kind: 'wheel', intensity: 3, text: 'Spin the wheel. Which question do you answer?', tool: { labels: ['Worst thing you bought', 'Your worst date', 'Your worst habit', 'A hard truth', 'Gossip to correct', 'Free pass'] } },
  { kind: 'wheel', intensity: 4, text: 'Spin the wheel. Time to confess.', tool: { labels: ['A regret', 'A secret', 'Your last cry', 'Your red flag', 'Take 2 {shots}', 'Free pass'] } },
  { kind: 'timer', intensity: 3, text: 'You have 30 seconds. Tell us about your worst date without stopping. Stop and {drink}.', tool: { seconds: 30 }, topics: ['past_relationships'] },
  { kind: 'timer', intensity: 4, text: 'You have 20 seconds. Name your bad habits. Fewer than three and you {drink}.', tool: { seconds: 20 } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. Ask the player it lands on what they regret the most this year.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. Tell the player it lands on your first impression of them. No filter.', people: { min: 3, max: null } },
  { kind: 'vote', intensity: 3, text: 'Who here is the biggest gossip? They tell us the latest story.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 4, text: 'Who here is most likely to ghost someone? They tell us their worst ghosting story.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 4, text: 'Who here has the worst taste in exes? They {drink}.', tool: { seconds: 3 }, people: { min: 3, max: null }, topics: ['past_relationships'] },
  { kind: 'vote', intensity: 3, text: 'Who here tries hardest to look rich? Most votes takes {shot}.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 3, text: 'Who here is best at keeping a secret? They tell us one of their own.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'rule', intensity: 2, text: 'Everyone ends every sentence with "charot" until the next wild card. Whoever forgets takes {shot}.', rule: 'End every sentence with "charot". Forget and take {shot}' },
  { kind: 'rule', intensity: 2, text: 'No English until the next wild card. Any other language counts. Slip and take {shot}.', rule: 'No English. Slip and take {shot}' },
];

const id = (n: number) => `social-${String(n).padStart(3, '0')}`;

const truthCards: QueuedCard[] = TRUTHS.map(([text, intensity, category, extra], i) => ({
  id: id(i + 1), text, cardType: 'question', intensity, category, topics: ['social_media', ...(extra ?? [])],
}));
const dareCards: QueuedCard[] = DARES.map(([text, intensity, category, extra], i) => ({
  id: id(TRUTHS.length + i + 1), text, cardType: 'action', intensity, category, topics: ['social_media', ...(extra ?? [])],
}));
const toolCards: QueuedCard[] = TOOLS.map((r, i) => ({
  id: id(TRUTHS.length + DARES.length + i + 1), text: r.text, cardType: 'action', intensity: r.intensity, category: 'dares', topics: ['social_media', ...(r.topics ?? [])],
  kind: r.kind, tool: r.tool, outcomes: r.outcomes, people: r.people, rule: r.rule,
}));

export const SOCIAL_CARDS: QueuedCard[] = [...truthCards, ...dareCards, ...toolCards];
