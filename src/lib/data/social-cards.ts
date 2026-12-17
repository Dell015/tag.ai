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
  ['Anong "never again" purchase niyo?', 1, 'memories', ['money']],
  ['Ano ang ginagawa mo kapag burnout ka na?', 2, 'deep_philosophical', ['mental_health']],
  ['Kinakausap mo ba ang sarili mo kapag nagluluto o mag-isa ka?', 2, 'confessions'],
  ['Anong skills bukod sa course mo ang worth it i-upskill?', 1, 'hot_takes', ['career']],
  ['Ano ang isang halimbawa ng "mahal at premium pero hindi pala maganda"?', 1, 'hot_takes', ['money']],
  ['Ano ang pinakakaraniwang maling akala tungkol sa course mo?', 1, 'hot_takes'],
  ['Ano ang brutal truth sa paghahanap ng trabaho na walang nagsasabi?', 2, 'hot_takes', ['career']],
  ['Ano ang life lesson na natutunan mo ngayong taon?', 1, 'memories'],
  ['Anong inumin ang pinapares mo sa alak?', 3, 'hot_takes'],
  ['Ano ang isang bagay na ginawa mo na nagpausad sa iyo, kahit ano pa iyon?', 1, 'memories'],
  ['Ano ang kailangan mong marinig ngayon?', 2, 'deep_philosophical'],
  ['Anong pagkain ang mas masarap kinabukasan kaysa bagong luto?', 1, 'hot_takes'],
  ['Anong blind buy ang nasusulit mo hanggang ngayon?', 1, 'memories', ['money']],
  ['Ano ang ginagawa mo kapag pagod na pagod ka na sa school o trabaho?', 1, 'memories', ['work']],
  ['Paano ka nagagalit sa healthy na paraan?', 2, 'deep_philosophical'],
  ['Ano ang common sa iba na nahihirapan kang gawin?', 2, 'deep_philosophical'],
  ['Ano ang mga senyales na lowkey intelligent ang isang tao?', 1, 'hot_takes'],
  ['Ano ang hard truth na natutunan mo ngayong taon?', 2, 'deep_philosophical'],
  ['Ano ang pangit sa ugali mo na alam mong aware ka?', 3, 'confessions'],
  ['Ano ang hard pill to swallow sa buhay?', 3, 'deep_philosophical'],
  ['Naramdaman mo na bang ikaw ang odd one out? Kailan?', 2, 'deep_philosophical'],
  ['Ano ang holy grail hygiene tip mo?', 1, 'hot_takes'],
  ['Naniniwala ka ba na kung para sa iyo, kusa itong darating?', 2, 'deep_philosophical'],
  ['Ano ang testimony mo na may Diyos?', 3, 'deep_philosophical', ['religion']],
  ['Ano ang pinakamalaking pinagsisisihan mo ngayong taon?', 3, 'confessions'],
  ['Anong ginagawa mo mag-isa na hindi mo aaminin sa iba?', 4, 'confessions'],
  ['Ano ang sikretong gusto mo nang sabihin pero hindi pa pwede?', 4, 'confessions'],
  ['Kailan ka huling umiyak, at bakit?', 3, 'deep_philosophical', ['mental_health']],
  ['Ano ang pinakamalaking kasinungalingan na sinabi mo sa magulang mo?', 4, 'confessions', ['family']],
  ['Ano ang bagay na tinatago mo sa pamilya mo hanggang ngayon?', 4, 'confessions', ['family']],
  ['Ano ang pinakawild na ginawa mo noong lasing ka?', 3, 'memories'],
  // Love and exes
  ['Dinedelete mo ba ang pictures ninyo ng ex mo kahit maayos ang hiwalayan? Bakit o bakit hindi?', 3, 'relationships', ['past_relationships']],
  ['Saan ka nagkulang sa huling relationship mo?', 4, 'relationships', ['past_relationships']],
  ['Sino ang nagkulang sa inyo ng ex mo, ikaw o siya?', 4, 'relationships', ['past_relationships']],
  ['Bakit sa tingin mo nananatili ang iba sa relationship na nakakadrain?', 3, 'relationships'],
  ['Ano ang unpopular opinion mo tungkol sa romantic relationships?', 3, 'controversial', ['relationships']],
  ['Ano ang pinaka-obvious na senyales na hindi magtatagal ang isang couple?', 3, 'relationships'],
  ['Ano ang red flag mo sa relationships?', 3, 'relationships'],
  ['Ano ang pinaka-toxic na nagawa mo sa ex mo?', 4, 'confessions', ['past_relationships']],
  ['Nag-ghost ka na ba ng tao? Bakit?', 3, 'relationships'],
  ['Ano ang ginagawa mo kapag may nagugustuhan ka na hindi ka naman gusto?', 3, 'relationships'],
  ['Ano ang pinakamasamang date na napuntahan mo?', 2, 'memories', ['past_relationships']],
  ['Ano ang pinakamahirap na parte ng pagiging single?', 2, 'relationships'],
  ['Ano ang pinakamahirap na parte ng pagiging nasa relationship?', 2, 'relationships'],
  // Imagine
  ['May nagbigay sa iyo ng isang milyon pero dapat mong gastusin para sa business. Anong business ang itatayo mo?', 1, 'hypotheticals', ['money']],
  ['Naging billionaire ka bigla. Ano ang una mong bibilhin at bakit?', 1, 'hypotheticals', ['money']],
  ['Kung makakabalik ka sa isang araw ng buhay mo, alin ang pipiliin mo?', 2, 'hypotheticals'],
  ['Kung may isang alaala na pwede mong burahin, ano iyon?', 3, 'hypotheticals'],
  ['Kung isang linggo ka na lang mabubuhay, ano ang una mong gagawin?', 3, 'hypotheticals', ['death']],
  ['Kung magpalit kayo ng buhay ng isang tao dito sa isang araw, sino at bakit?', 2, 'hypotheticals'],
  ['Kung mababasa mo ang isip ng isang tao ngayon, sino siya at ano ang gusto mong malaman?', 4, 'hypotheticals'],
  ['Kung bibigyan ka ng isang milyon para mawala sa social media ng isang taon, tatanggapin mo ba?', 2, 'hypotheticals', ['money']],
  // Best and worst
  ['Ano ang pinakamasamang trabaho o part-time na pinasukan mo?', 1, 'memories', ['work']],
  ['Ano ang pinakamasarap na pagkain na natikman mo sa buong buhay mo?', 1, 'memories'],
  ['Ano ang pinakamasamang trip o travel mo?', 1, 'memories'],
  ['Ano ang pinakanakakatakot na nangyari sa iyo?', 2, 'memories', ['fears']],
  ['Ano ang pinakapangit na regalo na natanggap mo, at ano ang ginawa mo rito?', 1, 'memories'],
  ['Ano ang pinakamalas na nangyari sa iyo ngayong taon?', 2, 'memories'],
  ['Ano ang pinakanakakahiyang nangyari sa iyo sa harap ng maraming tao?', 2, 'memories'],
  // Inconvenient and annoying
  ['Ano ang pinakanakakainis sa pagsakay sa jeep o MRT?', 1, 'hot_takes'],
  ['Ano ang pinakanakakainis na ugali ng kasama sa bahay?', 2, 'roasts'],
  ['Ano ang pinaka-inconvenient sa pagiging adult na hindi sinabi sa iyo noon?', 2, 'hot_takes'],
  ['Anong ugali ng tao ang ayaw mong kasama sa travel?', 2, 'roasts'],
  ['Ano ang pinakamahirap tiisin na bagay dito sa Pilipinas?', 1, 'hot_takes'],
  ['Anong college program ang lowkey sayang o hindi masyadong nagagamit?', 3, 'controversial', ['career']],
  ['Ano ang pinaka-sumisigaw ng "pa-sosyal" dito sa Pilipinas?', 2, 'roasts'],
  ['Ano ang weirdest na first name na nakilala mo?', 1, 'hot_takes'],
  ['Anong libreng bagay sa Pilipinas ang dapat samantalahin ng lahat?', 1, 'hot_takes'],
  // Gossip
  ['Ano ang pinakabaliw na chika tungkol sa isang celebrity na narinig mo? Walang pangalan.', 3, 'confessions'],
  ['Ano ang pinakamalaking tsismis tungkol sa barkada na hindi nila alam?', 4, 'confessions'],
  ['Sino ang pinaka-marites sa grupo ninyo, at ano ang pinakabago niyang chika?', 3, 'roasts'],
  ['Anong chika noong high school ang totoo pala?', 2, 'memories'],
  ['Anong tsismis tungkol sa iyo ang gusto mong maitama?', 3, 'confessions'],
  ['Ano ang swear mong nakita mo pero wala kang proof?', 2, 'memories'],
  // Confessing
  ['Ano ang pinakamasamang nagawa mo na hindi mo pa nasasabi kahit kanino?', 5, 'confessions'],
  ['Ano ang ninakaw mo, kahit maliit lang, na hindi pa nalalaman?', 4, 'confessions'],
  ['Ano ang pinakamalaking kasinungalingan na sinabi mo sa kaibigan?', 4, 'confessions'],
  ['Sino ang pinagsisisihan mong nasaktan mo?', 4, 'deep_philosophical'],
  ['Anong sorry ang hindi mo pa nasasabi hanggang ngayon?', 4, 'deep_philosophical'],
  ['Anong utang na loob ang hindi mo pa nababayaran?', 3, 'deep_philosophical', ['family']],
];

/** Dares: things to do. */
const DARES: Q[] = [
  ['Sabihin sa player sa kanan mo ang isang bagay na gusto mong sabihin pero hindi mo nasabi.', 4, 'dares'],
  ['Magkuwento ng isang chika na alam mo, walang pangalan, sa loob ng 20 seconds.', 3, 'dares'],
  ['Gawin ang pinakamasamang first impression mo sa bagong kakilala. Ire-rate ito ng grupo.', 2, 'dares'],
  ['Magbigay ng 20 second na speech tungkol sa pinakamagandang nangyari sa iyo ngayong taon.', 2, 'dares'],
  ['Sabihin ang hard truth sa player sa kaliwa mo. Kailangan niyang magpasalamat.', 5, 'dares'],
  ['Ikuwento ang pinakamalaki mong pinagsisisihan sa loob ng 30 seconds, walang filter.', 4, 'dares'],
  ['Mag-confess ng isang bagay na hindi pa alam ng grupo. Kung wala, {drink} twice.', 4, 'dares'],
  ['I-rate ang bawat player bilang kaibigan mula 1 hanggang 10 at sabihin kung bakit.', 4, 'dares'],
  ['Gayahin ang pinaka-marites sa grupo habang nagkukuwento ng chika.', 3, 'dares'],
  ['Sabihin sa player sa kanan mo ang unang impression mo sa kanya, walang preno.', 4, 'dares'],
];

interface Tool {
  kind: CardKind; text: string; intensity: number; tool?: CardTool; outcomes?: string[]; rule?: string;
  people?: { min: number; max: number | null }; topics?: string[];
}

/** Cards that bring their own tool, and rules. */
const TOOLS: Tool[] = [
  { kind: 'dice', intensity: 3, text: 'Roll the die. Sagutin ang tanong na lalabas.', tool: { dice: 1 },
    outcomes: ['Anong "never again" purchase mo?', 'Ano ang pinakamasamang date mo?', 'Ano ang hard pill to swallow sa buhay?', 'Ano ang pangit sa ugali mo na aware ka?', 'Anong tsismis tungkol sa iyo ang gusto mong itama?', 'Free pass. Pumili ng player na sasagot.'] },
  { kind: 'dice', intensity: 5, text: 'Roll the die. Ganoong karaming player ang magsasabi ng isang bagay na tinatago nila.', tool: { dice: 1 }, people: { min: 3, max: null } },
  { kind: 'coin', intensity: 4, text: 'Flip the coin. Confess o pay.', outcomes: ['Heads: sabihin ang isang kasalanan na hindi mo pa nasasabi.', 'Tails: {drink} twice.'] },
  { kind: 'coin', intensity: 3, text: 'Flip the coin. Hard truth o sweet truth.', outcomes: ['Heads: sabihin ang hard truth sa player na gusto mo.', 'Tails: sabihin ang pinakamagandang bagay sa player na gusto mo.'] },
  { kind: 'coin', intensity: 3, text: 'Flip the coin. Ex o bukas.', outcomes: ['Heads: ikuwento ang pinakamasamang ginawa sa iyo ng ex mo.', 'Tails: ikuwento ang gusto mong mangyari sa susunod na taon.'], topics: ['past_relationships'] },
  { kind: 'wheel', intensity: 3, text: 'Spin the wheel. Aling tanong ang sasagutin mo?', tool: { labels: ['Never again purchase', 'Pinakamasamang date', 'Ugaling pangit mo', 'Hard pill sa buhay', 'Tsismis na itatama', 'Free pass'] } },
  { kind: 'wheel', intensity: 4, text: 'Spin the wheel. Time to confess.', tool: { labels: ['Pinagsisisihan mo', 'Sikretong tinatago', 'Huling iyak mo', 'Red flag mo', '{drink} twice', 'Free pass'] } },
  { kind: 'timer', intensity: 3, text: 'You have 30 seconds. Ikuwento ang pinakamasamang date mo nang hindi humihinto. Huminto at {drink}.', tool: { seconds: 30 }, topics: ['past_relationships'] },
  { kind: 'timer', intensity: 4, text: 'You have 20 seconds. Sabihin lahat ng pangit sa ugali mo. Kulang sa tatlo at {drink}.', tool: { seconds: 20 } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. Ask the player it lands on what they regret the most this year.', people: { min: 3, max: null } },
  { kind: 'bottle', intensity: 4, text: 'Spin the bottle. Sabihin sa player na tinamaan ang unang impression mo sa kanya, walang preno.', people: { min: 3, max: null } },
  { kind: 'vote', intensity: 3, text: 'Who here is the biggest marites? Count down and point. Sila ang magkukuwento ng latest chika.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 4, text: 'Who here is most likely to ghost someone? Count down and point. Sila ang magkukuwento ng worst ghosting nila.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 4, text: 'Who here has the worst taste in exes? Count down and point. They {drink}.', tool: { seconds: 3 }, people: { min: 3, max: null }, topics: ['past_relationships'] },
  { kind: 'vote', intensity: 3, text: 'Who here is the most pa-sosyal? Count down and point. The most pointed at takes {shot}.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'vote', intensity: 3, text: 'Who here can keep a secret best? Count down and point. They tell the group a secret of their own.', tool: { seconds: 3 }, people: { min: 3, max: null } },
  { kind: 'rule', intensity: 2, text: 'Everyone ends every sentence with "charot" until the next wild card. Whoever forgets takes {shot}.', rule: 'End every sentence with "charot". Forget and take {shot}' },
  { kind: 'rule', intensity: 2, text: 'Tagalog lang until the next wild card. Whoever speaks English takes {shot}.', rule: 'Tagalog lang. Speak English and take {shot}' },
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
