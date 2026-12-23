-- 046 (2026-12-23, D100): the approved card pass. Run after 045 and after the app update is live. Safe to run twice.
-- New wording for 271 cards, 60 new cards, 7 taken out, 21 old ones back at intensity 2. No row is deleted and no retired card
-- comes back: only cards that are live now are changed. The same rows ship in src/lib/data.

-- 1. Wording
update public.cards c set text = x.v from (select split_part(l, '|', 1) as id, substr(l, strpos(l, '|') + 1) as v from string_to_table($c$card-103|Is courtship still worth it, or is it outdated?
card-106|What gossip did you spread that you feel bad about?
card-124|What is the most high-maintenance thing about you?
card-138|What kind of tito or tita do you want to be someday? Are you on your way there?
card-141|Are you actually happy, or just used to it?
card-142|If your life stays exactly like this for 10 more years, are you okay with that?
card-146|Do you love your job, or just the salary?
card-155|At what age did you think your life would be all figured out? Is it?
card-156|What do you keep telling yourself is fine when it isn't?
card-168|Where will this barkada be in 10 years? Will we still be together?
card-184|Your life has a reset button, but you'd lose everyone you know. Do you press it?
card-187|Ketchup or gravy on fried chicken? You can't say both.
card-188|Is it okay to wear tsinelas (slippers) to the mall?
card-194|The store gave you too much change. Do you give it back?
card-195|Should fireworks be banned on New Year's Eve?
card-201|Should godparents give money every Christmas until the kid turns 18?
card-203|A friend who owes you money just posted their Boracay trip. Can you ask for it in the comments?
card-206|What matters more, a diploma or street smarts?
card-213|Is it wrong to come home from abroad without gifts for everyone?
card-230|Is it okay to use a connection to get a job?
play-040|You have 60 seconds. Confess something you have never told this group. Stay silent and {drink}.
play-042|Who here would win a singing contest? The winner picks someone to {drink}.
play-043|Who here is most likely to be late to their own wedding? Most votes: {drink}.
play-049|Roll the die. For that many turns, no English. Slip and {drink}.
play-066|Every penalty is doubled until the next wild card.
play-080|No savings by 30 means you made bad choices. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.
play-081|It's better to be single than to settle. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.
play-082|You don't need a college degree to succeed. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.
play-083|Married couples shouldn't live with their parents. Thumbs up or down. Smaller side: 30 seconds to change minds, or {drink}.
play-084|Career matters more than marriage.
play-085|Being kind matters more than being smart.
play-086|Life in the province beats life in Manila.
play-087|Social media is ruining relationships.
play-088|What is the best thing that could happen to you in the next 10 years?
play-092|Give a reason for every answer until the next wild card. No "because", take {shot}.
social-001|What did you buy that you will never, ever buy again?
social-002|What do you do when you're burned out?
social-003|Do you talk to yourself when you cook or when you're alone?
social-004|What skill outside your course or job is worth learning?
social-005|What is expensive and "premium" but not actually good?
social-006|What do people always get wrong about your course or job?
social-007|What is the brutal truth about job hunting that nobody tells you?
social-008|What life lesson did you learn this year?
social-009|What do you like to mix or pair with alcohol?
social-010|What is one thing you did that really moved your life forward?
social-011|What do you need to hear right now?
social-012|Naku, important question: what food tastes better the next day?
social-013|What did you buy without checking reviews that turned out great?
social-014|What do you do when school or work has drained you?
social-015|How do you get angry in a healthy way?
social-016|What is easy for other people but hard for you?
social-017|What is a quiet sign that someone is really smart?
social-018|What hard truth did you learn this year?
social-019|What is a bad habit of yours that you already know about?
social-020|What is the hardest truth about life to accept?
social-021|Have you ever felt like the odd one out? When?
social-022|What is your best hygiene tip? Sige, share it.
social-023|Do you believe that what is meant for you will come to you?
social-024|What moment in your life made you believe in God?
social-025|What is your biggest regret this year?
social-026|What do you do alone that you would never admit?
social-027|What secret do you want to tell but can't yet?
social-028|When did you last cry, and why?
social-029|What is the biggest lie you told your parents?
social-030|What are you still hiding from your family?
social-031|What is the wildest thing you did while drunk? Grabe, details please.
social-032|Do you delete photos with an ex even after a good breakup? Why or why not?
social-033|Where did you fall short in your last relationship?
social-034|Who was more at fault with your ex, you or them?
social-035|Why do you think people stay in relationships that drain them?
social-036|What is your unpopular opinion about romance?
social-037|What is the clearest sign that a couple won't last?
social-038|What is your own red flag in relationships?
social-039|What is the most toxic thing you did to an ex?
social-040|Have you ever ghosted someone? Uy, be honest. Why?
social-041|What do you do when you like someone who doesn't like you back?
social-042|What is the worst date you have been on?
social-043|What is the hardest part of being single?
social-044|What is the hardest part of being in a relationship?
social-045|Someone gives you a million pesos to start a business. What do you build?
social-046|You wake up a billionaire. What do you buy first, and why?
social-047|If you could go back to one day in your life, which one?
social-048|If you could erase one memory, what would it be?
social-049|If you had one week to live, what would you do first?
social-050|If you swapped lives with someone here for a day, who and why?
social-051|If you could read one person's mind right now, whose, and what do you want to know?
social-052|Would you leave social media for a year for a million pesos?
social-053|What is the worst job or side job you have had?
social-054|What is the best thing you have ever eaten? Sarap, right?
social-055|What is the worst trip you have been on?
social-056|What is the scariest thing that has happened to you?
social-057|What is the worst gift you have received, and what did you do with it?
social-058|What was your unluckiest moment this year? Malas!
social-059|What is the most embarrassing thing that happened to you in front of a crowd?
social-060|What is the most annoying thing about riding a jeep or the MRT?
social-061|What is the most annoying habit of someone you've lived with?
social-062|What is the most annoying part of being an adult that nobody warned you about?
social-063|What kind of person would you hate to travel with?
social-064|What is the hardest thing to put up with in the Philippines?
social-065|Which college course is secretly not worth it?
social-066|What screams "trying to look rich" in the Philippines?
social-067|What is the weirdest first name you have come across?
social-068|What free thing in the Philippines should everyone take advantage of?
social-069|What is the craziest gossip you've heard about a celebrity? No names.
social-070|What is the biggest gossip about this group that they don't know yet?
social-071|Who is the biggest gossip in your group, and what is their latest story?
social-072|What high school gossip turned out to be true?
social-073|What gossip about you do you want to correct?
social-074|What do you swear you saw, but have no proof of?
social-075|What is the worst thing you have done that you have told no one?
social-076|What have you stolen, even something small, that nobody knows about?
social-077|What is the biggest lie you told a friend?
social-078|Who do you regret hurting?
social-079|What sorry have you still not said?
social-080|What big favor have you never paid back?
social-081|Tell the player on your right something you always wanted to say but never did.
social-082|Share some gossip in 20 seconds. No names.
social-083|Act out your worst first impression with someone new. The group rates it.
social-084|Give a 20 second speech about the best thing that happened to you this year.
social-085|Tell the player on your left a hard truth. They have to say thank you.
social-086|Tell the group your biggest regret in 30 seconds. No filter.
social-087|Confess something this group doesn't know. If you have nothing, take 2 {shots}.
social-088|Rate each player as a friend from 1 to 10 and say why.
social-089|Copy the biggest gossip in the group while they tell a story.
social-090|Tell the player on your right your first impression of them. Hala, no filter.
social-091|Roll the die. Answer that many questions from the group.
social-092|Roll the die. That many players share something they've been hiding.
social-093|Flip the coin for yourself.
social-094|Flip the coin for the player on your left. No excuses.
social-095|Pick a player you want to know better. Flip the coin for them.
social-096|Spin the wheel. Which question do you answer?
social-098|You have 30 seconds. Tell us about your worst date without stopping. Stop and {drink}.
social-099|You have 20 seconds. Name your bad habits. Fewer than three and you {drink}.
social-101|Spin the bottle. Tell the player it lands on your first impression of them. No filter.
social-102|Who here is the biggest gossip? They tell us the latest story.
social-103|Who here is most likely to ghost someone? They tell us their worst ghosting story.
social-104|Who here has the worst taste in exes? They {drink}.
social-105|Who here tries hardest to look rich? Most votes takes {shot}.
social-106|Who here is best at keeping a secret? They tell us one of their own.
social-108|No English until the next wild card. Any other language counts. Slip and take {shot}.
topic-001|It is okay to lie to someone you love to protect them.
topic-002|If a friend cheats, you have to tell their partner.
topic-003|You can forgive someone who never said sorry.
topic-004|People should be judged by their usual self, not their worst moment.
topic-005|Keeping a friend's secret is always the loyal thing to do.
topic-006|A person can be good without believing in anything.
topic-007|You should return a wallet full of cash with no ID in it.
topic-008|It is fine to cut someone off after one big betrayal.
topic-009|It is wrong to take credit for a group project you barely worked on.
topic-010|Being too honest is just being rude.
topic-011|You should always tell a friend when they are making a mistake.
topic-012|Is it worse to hurt someone on purpose or by not caring?
topic-013|Cheating on a test is okay if the test is unfair.
topic-014|We do not choose who we fall for. It just happens.
topic-015|Success is mostly luck.
topic-016|If you could see how your life ends, would you look?
topic-017|Everything happens for a reason.
topic-018|There is one person out there for everyone.
topic-019|Is there anything after we die?
topic-020|If you replayed your life from the start, how much would change?
topic-021|Where you were born decides most of how your life goes.
topic-022|If you could ask one person from your past one question and get the whole truth, who and what?
topic-023|Meeting the right person at the wrong time is the saddest thing there is.
topic-024|What is one thing that was pure luck and changed everything for you?
topic-025|If every part of you was slowly replaced, would you still be you?
topic-026|You are the same person online as in real life.
topic-027|People can really change.
topic-028|What would you do if nobody could ever find out?
topic-029|You know yourself better than your best friend knows you.
topic-030|You become more like your parents as you get older.
topic-031|What is a belief you used to hold strongly and no longer do?
topic-032|First impressions are usually right.
topic-033|What do you pretend to be fine with that you are not?
topic-034|It is easier to be honest with strangers than with the people closest to you.
topic-035|AI will make life better for most of us.
topic-036|You can be real friends with someone you have never met.
topic-037|Rich people should not be able to buy their way out of every problem.
topic-038|Life would be better with no phones, if everyone agreed.
topic-039|Be loved by many, or loved deeply by one?
topic-040|A country should put the environment ahead of jobs.
topic-041|What will people in 50 years find strange about how we live?
topic-042|Remote work is better for people than working in an office.
topic-043|Students should be graded less and taught more.
topic-044|Online reviews have made us worse at deciding for ourselves.
topic-045|Everyone should spend a year serving their country or community.
topic-046|What is a job that will not exist when your children are adults?
topic-047|Having children is a bigger decision than getting married.
topic-048|What would you tell yourself at 18?
topic-049|What is something you did not value until it was gone?
topic-050|What does a good life look like to you, and is it the one you are living?
topic-051|Which small decision changed your life the most?
topic-052|What are you proud of that nobody around you knows about?
topic-053|What is the best advice you ever ignored?
topic-054|Who has been the biggest influence on who you are today?
topic-055|What did you want to be when you were ten, and what happened?
topic-056|What is something you used to be afraid of that does not scare you now?
topic-057|What habit would you give up first if you could?
topic-058|What is the best thing that happened to you this year?
topic-059|Banana ketchup beats tomato ketchup.
topic-060|Leaving a group chat without saying anything is rude.
topic-061|Splitting the bill evenly is the fair way.
topic-062|Skipping someone's videoke song is rude.
topic-063|People who are always early are more respectful, not just anxious.
topic-064|Being left on read, or being ghosted. Which is worse?
topic-065|Sweet spaghetti is the right kind of spaghetti.
topic-066|Karaoke is better when you are bad at it.
topic-067|Rice is needed in every proper meal.
topic-068|It is rude to be on your phone at the dinner table.
topic-069|Replying to a message right away is more polite than waiting.
topic-070|Halo-halo is better without the beans.
topic-071|It is fine to mute the group chat.
topic-072|Eating alone in a restaurant is more peaceful than awkward.
topic-073|Group photos should be taken once, not ten times.
topic-074|Bringing food to a party is a must, even if the host says not to.
topic-075|Sleeping in on weekends is better than any plan.
topic-076|Last meal on earth: fried chicken or sinigang?
topic-077|Would you rather know every truth, or be happy believing a lie?
topic-078|Would you rather have a job you love that pays little, or one you hate that pays well?
topic-079|Would you rather lose all your memories, or never make a new one?
topic-080|Would you rather be famous and disliked, or unknown and adored by a few?
topic-081|Would you rather always say what you think, or never speak again?
topic-082|Would you rather read minds, or turn invisible?
topic-083|Would you rather always arrive 20 minutes early, or always be 10 minutes late?
topic-084|Would you rather give up your phone for a year, or give up rice for a year?
topic-085|Would you rather live in the city, always busy, or in the province, quiet and far from everyone?
topic-086|Marry someone your family loves and you like, or someone you love and your family hates?
topic-087|Would you rather know the day you will die, or never know?
topic-088|Would you rather speak every language, or play every instrument perfectly?
topic-089|Would you rather never have to sleep, or never have to eat?
topic-090|Would you rather relive your best day once a year, or skip your worst day for good?
topic-091|Would you rather be rich and always alone, or poor and surrounded by people who love you?
topic-092|Would you rather have an hour with someone you lost, or an hour with your future self?
topic-093|Would you rather everyone could hear your thoughts for a day, or you could hear everyone else's?
topic-094|Tell the story of the best day you have had with someone at this table.
topic-095|Tell us about a time you were completely wrong and found out the hard way.
topic-096|Describe the strangest person you have ever met.
topic-097|Tell us about the most memorable trip you have taken, and why.
topic-098|Tell us about a time a stranger changed your day.
topic-099|Tell us about a time you were scared and it turned out fine.
topic-100|Tell us about the best meal of your life and who you shared it with.
topic-101|Tell us about someone who shaped who you are.
topic-102|Tell us about a time you got completely lost.
topic-103|Tell us about the most embarrassing thing that happened to you at school or work.
topic-104|Tell us about a time you had to say goodbye to someone or something that mattered.
topic-105|Tell us about the kindest thing someone has done for you.
topic-106|Tell us about a job, school or place you thought you would hate and ended up loving.
topic-107|Tell us about a time you laughed so hard you could not stop.
topic-108|Tell us about a risk you took that you are glad you took.
topic-109|Tell us about the first time you felt properly grown up.
adult-027|How many people have you slept with? Say the number or take 2 {shots}.
adult-056|Have you ever slept with a friend's ex? Answer or take 2 {shots}.
adult-063|What is the worst excuse you have used to leave a date early?
adult-088|Have you ever cheated or been cheated on? Tell the story or take 2 {shots}.
adult-098|Never have I ever checked an ex's new partner online. Everyone who has must {drink}.
adult-110|Never have I ever sent a flirty message to the wrong person. Everyone who has must {drink}.
adult-117|Read the last flirty message you sent out loud, or take 2 {shots}.
play-adult-008|Roll the die. That many players share their worst pickup line.
play-adult-011|Spin the bottle. Ask the player it lands on any bedroom question. They answer or take 2 {shots}.
play-adult-012|Spin the bottle. You and the player it lands on both say how many people you have slept with, or take 2 {shots} each.
play-adult-015|Who here is the wildest in bed? Most votes answers one question from the group.
play-adult-016|Who here has the most experience? They pick someone to {drink}.
play-adult-020|You have 30 seconds. Tell your best hookup story with no names. Stop early and take 2 {shots}.
outing-1|What is the worst thing that happened to you on a road trip?
outing-5|Describe your ideal outing in one sentence.
office-5|Pitch your worst business idea in 10 seconds.
pasko-5|Who in your family would win a karaoke battle?
pulutan-2|Hold a plank until the next player finishes their turn.
afterdark-4|Which text did you send that you regretted the next morning?
afterdark-5|What small thing instantly makes you attracted to someone?
nodares-1|Give the group your best bedroom eyes for 5 seconds.
nodares-3|Pick a player who agrees and slow dance with them for 10 seconds.$c$, E'\n') l) x
where c.id = x.id and c.status = 'approved';

-- 2. Wheel labels, coin sides and rule lines that changed with their card
update public.cards c set extra = c.extra || x.v::jsonb from (select split_part(l, '|', 1) as id, substr(l, strpos(l, '|') + 1) as v from string_to_table($c$play-066|{"rule":"Every penalty is doubled"}
play-092|{"rule":"Give a reason for every answer. Slip and take {shot}"}
social-093|{"outcomes":["Heads: a truth. The group asks you.","Tails: a dare. The group picks it."]}
social-094|{"outcomes":["Heads: a truth. The group asks them.","Tails: a dare. The group picks it."]}
social-095|{"outcomes":["Heads: a truth. The group asks them.","Tails: a dare. The group picks it."]}
social-096|{"tool":{"labels":["Worst thing you bought","Your worst date","Your worst habit","A hard truth","Gossip to correct","Free pass"]}}
social-097|{"tool":{"labels":["A regret","A secret","Your last cry","Your red flag","Take 2 {shots}","Free pass"]}}
social-108|{"rule":"No English. Slip and take {shot}"}
play-adult-005|{"tool":{"labels":["Truth: your last kiss","Dare: flirt for 10 seconds","Take 2 {shots}","Compliment a player","Free pass","Everyone takes {shot}"]}}
play-adult-014|{"tool":{"labels":["Your wildest hookup","Your biggest turn-on","Your type in bed","Take 2 {shots}","Who here you would kiss","Free pass"]}}
play-adult-017|{"tool":{"labels":["Your best ex","Your worst ex","Your longest relationship","Your last kiss","Take 2 {shots}","Free pass"]}}$c$, E'\n') l) x
where c.id = x.id and c.status = 'approved';

-- 3. Whole-table votes: a side to take, or two things to choose between
update public.cards c set extra = c.extra || '{"ask":"agree"}' where c.status = 'approved' and (c.id between 'topic-001' and 'topic-011' or c.id between 'topic-013' and 'topic-015' or c.id between 'topic-017' and 'topic-018' or c.id between 'topic-026' and 'topic-027' or c.id between 'topic-029' and 'topic-030' or c.id between 'topic-034' and 'topic-038' or c.id between 'topic-042' and 'topic-045' or c.id between 'topic-059' and 'topic-063' or c.id between 'topic-065' and 'topic-075' or c.id = any (select 'topic-' || lpad(n, 3, '0') from string_to_table('21 23 32 40 47', ' ') n));
update public.cards c set extra = c.extra || '{"ask":"rather"}' where c.status = 'approved' and (c.id between 'topic-076' and 'topic-093' or c.id = any (select 'topic-' || lpad(n, 3, '0') from string_to_table('39 64', ' ') n));

-- 4. Topics, so "Topics to skip" reaches the 18+ cards
update public.cards c set topics = '{games,past_relationships}' where c.status = 'approved' and (c.id = any (select 'play-' || lpad(n, 3, '0') from string_to_table('46', ' ') n));
update public.cards c set topics = '{adult,sexual_content}' where c.status = 'approved' and (c.id between 'adult-001' and 'adult-004' or c.id between 'adult-008' and 'adult-010' or c.id between 'adult-012' and 'adult-013' or c.id between 'adult-022' and 'adult-023' or c.id between 'adult-027' and 'adult-046' or c.id between 'adult-048' and 'adult-052' or c.id between 'adult-054' and 'adult-055' or c.id between 'adult-057' and 'adult-062' or c.id between 'adult-064' and 'adult-081' or c.id between 'adult-102' and 'adult-110' or c.id between 'adult-112' and 'adult-114' or c.id between 'adult-116' and 'adult-118' or c.id between 'adult-120' and 'adult-123' or c.id = any (select 'adult-' || lpad(n, 3, '0') from string_to_table('6 16 19 25 94', ' ') n) or c.id between 'play-adult-001' and 'play-adult-002' or c.id between 'play-adult-004' and 'play-adult-005' or c.id between 'play-adult-007' and 'play-adult-016' or c.id between 'play-adult-018' and 'play-adult-020');
update public.cards c set topics = '{adult,past_relationships}' where c.status = 'approved' and (c.id between 'adult-082' and 'adult-083' or c.id between 'adult-086' and 'adult-088' or c.id between 'adult-091' and 'adult-093' or c.id between 'adult-098' and 'adult-100' or c.id = any (select 'adult-' || lpad(n, 3, '0') from string_to_table('5 14 95', ' ') n));
update public.cards c set topics = '{adult,sexual_content,past_relationships}' where c.status = 'approved' and (c.id between 'adult-084' and 'adult-085' or c.id between 'adult-089' and 'adult-090' or c.id = any (select 'adult-' || lpad(n, 3, '0') from string_to_table('47 56 97', ' ') n) or c.id = any (select 'play-adult-' || lpad(n, 3, '0') from string_to_table('17', ' ') n));

-- 5. Cards coming back into play
update public.cards c set intensity = 2 where c.status = 'approved' and (c.id between 'card-186' and 'card-188' or c.id between 'card-190' and 'card-192' or c.id between 'card-194' and 'card-195' or c.id = any (select 'card-' || lpad(n, 3, '0') from string_to_table('1 100', ' ') n) or c.id = any (select 'play-' || lpad(n, 3, '0') from string_to_table('42', ' ') n) or c.id between 'social-004' and 'social-006' or c.id between 'social-067' and 'social-068' or c.id = any (select 'social-' || lpad(n, 3, '0') from string_to_table('12 17 22 60 64', ' ') n));

-- 6. The old pack cards join one deck each (extra.only) and keep their ids
update public.cards c set pack_id = null, topics = case when x.t = '' then '{}'::text[] else string_to_array(x.t, ' ') end,
  adult = (x.d = 'adult'), extra = jsonb_build_object('only', x.d)
from (select split_part(l, '|', 1) as id, split_part(l, '|', 2) as d, split_part(l, '|', 3) as t from string_to_table($c$videoke-1|barkada|
videoke-2|barkada|
videoke-5|deep|
outing-1|life|
outing-2|barkada|
outing-5|life|
outing-6|barkada|
office-2|life|work
office-3|barkada|work
office-4|barkada|work
office-5|barkada|work
office-6|barkada|work
pasko-2|life|family
pasko-5|life|family
pasko-6|life|family
deep-1|deep|self_awareness
deep-2|deep|friends relationships
deep-4|deep|self_awareness
deep-5|deep|relationships
deep-6|deep|future
pulutan-1|barkada|
pulutan-2|barkada|
pulutan-3|barkada|
pulutan-4|barkada|
pulutan-5|barkada|
pulutan-6|barkada|
afterdark-1|spicy|dating
afterdark-2|adult|adult sexual_content
afterdark-3|spicy|dating
afterdark-4|spicy|dating
afterdark-5|spicy|dating
afterdark-6|spicy|dating
nodares-1|adult|adult sexual_content
nodares-3|adult|adult sexual_content
nodares-4|adult|adult
nodares-5|spicy|dating$c$, E'\n') l) x
where c.id = x.id and c.status = 'approved';

-- 7. New cards: id, kind, question or action, intensity, category, topics, tool settings, text
insert into public.cards (id, kind, card_type, intensity, category, topics, extra, text, status, source, reviewed_at)
select p[1], p[2], case p[3] when 'q' then 'question' else 'action' end, p[4]::smallint, p[5], string_to_array(p[6], ' '),
  coalesce(nullif(p[7], '')::jsonb, '{}'::jsonb) || jsonb_build_object('only', split_part(p[1], '-', 2)), p[8], 'approved', 'seed', now()
from (select string_to_array(l, '|') as p from string_to_table($c$only-deep-01|truth|q|3|deep_philosophical|self_awareness||What do you miss that is hard to explain to anyone?
only-deep-02|truth|q|3|memories|mental_health||When did you feel most alone in a full room?
only-deep-03|truth|q|3|deep_philosophical|family||What kind thing have you never told your parents?
only-deep-04|truth|q|2|memories|friends||Which compliment do you still remember years later?
only-deep-05|truth|q|4|deep_philosophical|mental_health||What are you tired of being strong about?
only-deep-06|truth|q|4|deep_philosophical|friends||Who saw the worst of you and stayed?
only-deep-07|truth|q|3|deep_philosophical|self_awareness||What did you have to learn on your own?
only-deep-08|truth|q|2|deep_philosophical|self_awareness||What small thing would make your life better this week?
only-deep-09|truth|q|3|deep_philosophical|friends||What do you wish someone had asked you this year?
only-deep-10|truth|q|2|deep_philosophical|self_awareness||When do you feel most at peace?
only-deep-11|truth|q|4|memories|family trauma||What part of growing up hurt the most?
only-deep-12|truth|q|3|deep_philosophical|self_awareness||What have you outgrown but still hold on to?
only-deep-13|truth|q|2|deep_philosophical|money||What do you need more of: rest, money or people?
only-deep-14|truth|q|4|deep_philosophical|mental_health||Whose voice do you hear when you doubt yourself?
only-deep-15|truth|q|3|deep_philosophical|friends||What do you hope people say about you when you leave the room?
only-deep-16|truth|q|3|deep_philosophical|self_awareness||What surprised you about yourself lately?
only-deep-17|truth|q|4|deep_philosophical|self_awareness||What are you still waiting for permission to do?
only-deep-18|truth|q|3|memories|friends||Which friendship changed you the most, and how?
only-deep-19|truth|q|4|memories|relationships||What was the hardest yes you ever said?
only-deep-20|truth|q|4|memories|past_relationships||What are you glad never worked out?
only-deep-21|truth|q|4|deep_philosophical|mental_health||What do you do when nobody checks on you?
only-deep-22|truth|q|2|deep_philosophical|family||What does home feel like to you?
only-deep-23|dare|a|3|deep_philosophical|friends||Look at the player on your left and tell them one thing you respect about them.
only-deep-24|dare|a|3|deep_philosophical|friends||Tell the group who you want to thank tonight, and for what.
only-deep-25|timer|a|3|memories|self_awareness|{"tool":{"seconds":60}}|You have 60 seconds. Tell us about a choice that changed you.
only-deep-26|bottle|a|3|deep_philosophical|friends|{"people":{"min":3,"max":null}}|Spin the bottle. Tell that player something good they don't see in themselves.
only-deep-27|dice|a|2|memories|family|{"tool":{"dice":1}}|Roll the die. Name that many people who shaped you.
only-deep-28|truth|q|2|deep_philosophical|self_awareness|{"everyone":true}|One word for how this year felt?
only-deep-29|truth|q|3|deep_philosophical|friends|{"everyone":true}|Who do you call first when things go wrong?
only-deep-30|vote|q|3|deep_philosophical|relationships|{"tool":{"seconds":3},"everyone":true,"ask":"agree"}|Being understood matters more than being loved.
only-spicy-01|truth|q|3|relationships|dating||Who here would you date for exactly one week?
only-spicy-02|truth|q|3|confessions|dating||What is the boldest thing you have done for a crush?
only-spicy-03|truth|q|3|relationships|dating||Which player would you let plan your love life?
only-spicy-04|truth|q|3|relationships|dating||What is your worst flirting fail?
only-spicy-05|truth|q|4|relationships|dating||Who here is the biggest heartbreaker?
only-spicy-06|truth|q|4|confessions|dating||What about your love life would shock this group?
only-spicy-07|truth|q|4|confessions|dating||Have you ever liked two people at once? What happened?
only-spicy-08|truth|q|4|confessions|dating||What was the last lie you told someone you liked?
only-spicy-09|truth|q|3|confessions|dating||Who was your most embarrassing crush?
only-spicy-10|truth|q|3|relationships|dating||What is the fastest you have ever fallen for someone?
only-spicy-11|truth|q|3|relationships|self_awareness||What do you do when you want attention?
only-spicy-12|truth|q|4|confessions|dating past_relationships||Which player should never meet your ex?
only-spicy-13|truth|q|4|relationships|friends||What is the messiest drama you ever started?
only-spicy-14|truth|q|4|confessions|dating||Who here would you trust least around your crush?
only-spicy-15|truth|q|4|confessions|dating||What message do you wish you had sent?
only-spicy-16|truth|q|3|relationships|dating||What pickup line actually worked on you?
only-spicy-17|truth|q|4|confessions|friends||Which player knows too much about you?
only-spicy-18|truth|q|5|confessions|dating||What would you only admit after midnight?
only-spicy-19|dare|a|3|dares|dating||Flirt with an empty chair for 15 seconds.
only-spicy-20|dare|a|3|dares|dating||Write the player on your right a dating bio. Say it out loud.
only-spicy-21|dare|a|3|dares|dating past_relationships||Say your most dramatic breakup line, teleserye style.
only-spicy-22|dare|a|4|dares|dating||Stare at the player across from you for 20 seconds. Smile first and {drink}.
only-spicy-23|dare|a|3|dares|dating||Show your top three emojis and explain each one.
only-spicy-24|vote|a|3|dares|dating|{"tool":{"seconds":3},"people":{"min":3,"max":null}}|Who here falls in love the fastest? Most votes: {drink}.
only-spicy-25|vote|a|3|dares|friends|{"tool":{"seconds":3},"people":{"min":3,"max":null}}|Who here has the most dangerous smile? The winner gives out 2 {shots}.
only-spicy-26|bottle|a|4|dares|friends|{"people":{"min":3,"max":null}}|Spin the bottle. That player picks: tell a secret or take 2 {shots}.
only-spicy-27|coin|a|4|dares|dating past_relationships|{"outcomes":["Heads: tell us about a past crush.","Tails: the group guesses one."]}|Flip the coin. It is about your crush.
only-spicy-28|dice|a|3|dares|dating|{"tool":{"dice":1}}|Roll the die. Name that many things you find attractive.
only-spicy-29|truth|q|3|relationships|dating|{"everyone":true}|What is the smoothest way someone has flirted with you?
only-spicy-30|timer|a|4|dares|dating|{"tool":{"seconds":30}}|You have 30 seconds. Convince the group you are great to date.$c$, E'\n') l) x
on conflict (id) do nothing;

-- 8. Taken out: two unsafe cards and five from the packs. Retired pack cards stay retired and no longer point at a pack.
update public.cards c set status = 'retired', reviewed_at = coalesce(c.reviewed_at, now())
where c.id in ('adult-053', 'adult-096', 'videoke-6', 'office-1', 'deep-3', 'nodares-2', 'nodares-6') and c.status = 'approved';
update public.cards c set pack_id = null where c.pack_id is not null;

-- 9. Which decks the moved, new and returning cards are in (card_decks mirrors src/lib/game/decks.ts)
delete from public.card_decks d using public.cards c where c.id = d.card_id and (c.extra ? 'only' or (c.id between 'card-186' and 'card-188' or c.id between 'card-190' and 'card-192' or c.id between 'card-194' and 'card-195' or c.id = any (select 'card-' || lpad(n, 3, '0') from string_to_table('1 100', ' ') n) or c.id = any (select 'play-' || lpad(n, 3, '0') from string_to_table('42', ' ') n) or c.id between 'social-004' and 'social-006' or c.id between 'social-067' and 'social-068' or c.id = any (select 'social-' || lpad(n, 3, '0') from string_to_table('12 17 22 60 64', ' ') n)));
insert into public.card_decks (card_id, deck_id) select c.id, c.extra ->> 'only' from public.cards c where c.status = 'approved' and c.extra ? 'only' on conflict do nothing;
insert into public.card_decks (card_id, deck_id) select x.id, d from (select split_part(l, '|', 1) as id, substr(l, strpos(l, '|') + 1) as v from string_to_table($c$card-001|barkada
card-100|barkada
card-186|barkada
card-187|barkada
card-188|barkada
card-190|barkada
card-191|barkada
card-192|barkada
card-194|barkada
card-195|barkada
play-042|barkada
social-004|barkada
social-005|barkada
social-006|barkada
social-012|barkada
social-017|barkada
social-022|barkada
social-060|barkada
social-064|barkada
social-067|barkada
social-068|barkada$c$, E'\n') l) x, string_to_table(x.v, ' ') d on conflict do nothing;

-- 10. Packs are no longer sold (owned rows stay), and "heat" becomes plain words
update public.shop_items set active = false where kind = 'pack';
update public.shop_items set description = 'Bold from the first card.' where id = 'deck-spicy';
update public.decks set blurb = 'Bold from the first card' where id = 'spicy';
