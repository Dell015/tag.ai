-- ============================================================
-- Tag.ai Phase 1: Curated Card Library Seed
-- 
-- 100+ cards across all 9 categories, all 5 intensity levels.
-- Content references Filipino culture: barkada, inuman, Filipino
-- food, family dynamics, Filipino humor, and local slang.
--
-- All cards: deck_id = NULL, is_curated = true, user_id = NULL
-- At least 9 action cards (1+ per category)
-- ============================================================

-- ============================================================
-- CATEGORY: hot_takes
-- ============================================================

INSERT INTO cards (text, card_type, intensity, category, topics, audience_type, deck_id, is_curated) VALUES

-- Intensity 1 (Icebreaker / Family friendly)
('Jollibee is better than McDo. Fight me.', 'question', 2, 'hot_takes', ARRAY['food', 'opinions'], 'icebreaker', NULL, true),
('Adobo should always have soy sauce. No exceptions.', 'question', 1, 'hot_takes', ARRAY['food', 'opinions'], 'icebreaker', NULL, true),
('Jeepney or Grab? Which one is the real Filipino commute?', 'question', 1, 'hot_takes', ARRAY['lifestyle', 'opinions'], 'icebreaker', NULL, false),

-- Intensity 2
('Utang na loob is overrated. Agree or disagree?', 'question', 2, 'hot_takes', ARRAY['culture', 'values'], 'barkada', NULL, true),
('Filipino time is just bad time management, not culture.', 'question', 2, 'hot_takes', ARRAY['culture', 'opinions'], 'barkada', NULL, true),

-- Intensity 3
('People who flex on socmed are just insecure. Agree or disagree?', 'question', 3, 'hot_takes', ARRAY['social_media', 'opinions'], 'barkada', NULL, true),
('Is it okay to ghost someone if they''re boring?', 'question', 3, 'hot_takes', ARRAY['relationships', 'dating'], 'spicy', NULL, true),

-- Intensity 4
('Couples who post everything are compensating. Agree or disagree?', 'question', 4, 'hot_takes', ARRAY['relationships', 'social_media'], 'spicy', NULL, true),
('Body count matters in a relationship. Agree or disagree?', 'question', 4, 'hot_takes', ARRAY['relationships', 'sexual_content'], 'spicy', NULL, true),

-- Intensity 5
('What is your most controversial opinion, the kind that could get you canceled?', 'question', 5, 'hot_takes', ARRAY['opinions', 'controversial'], 'chaos', NULL, true),

-- Action card
('Stand up and defend your hottest take for 30 seconds. The group votes if you convinced them.', 'action', 2, 'hot_takes', ARRAY['opinions', 'challenge'], 'barkada', NULL, false),

-- ============================================================
-- CATEGORY: relationships
-- ============================================================

-- Intensity 1
('What''s the greenest green flag in a partner?', 'question', 1, 'relationships', ARRAY['dating', 'love'], 'icebreaker', NULL, true),
('Do you believe in "the one" or is love a choice?', 'question', 1, 'relationships', ARRAY['love', 'philosophy'], 'icebreaker', NULL, true),
('What love language do you speak most?', 'question', 1, 'relationships', ARRAY['love', 'self_awareness'], 'icebreaker', NULL, true),

-- Intensity 2
('What''s a red flag you ignored because they were cute?', 'question', 2, 'relationships', ARRAY['dating', 'past_relationships'], 'barkada', NULL, true),
('What''s the longest you''ve waited for a text back without losing it?', 'question', 2, 'relationships', ARRAY['dating', 'humor'], 'barkada', NULL, true),
('Would you date someone your barkada doesn''t approve of?', 'question', 2, 'relationships', ARRAY['dating', 'friends'], 'barkada', NULL, true),

-- Intensity 3
('Have you ever stayed in a relationship out of pity?', 'question', 3, 'relationships', ARRAY['dating', 'honesty'], 'spicy', NULL, true),
('What''s something you''d never tolerate in a partner?', 'question', 3, 'relationships', ARRAY['dating', 'boundaries'], 'barkada', NULL, true),

-- Intensity 4
('Who in this group would make the worst partner and why?', 'question', 4, 'relationships', ARRAY['friends', 'roasts'], 'spicy', NULL, true),
('What''s the pettiest reason you''ve broken up with someone?', 'question', 4, 'relationships', ARRAY['dating', 'past_relationships'], 'spicy', NULL, true),

-- Intensity 5
('What is the most toxic thing you have done in a relationship?', 'question', 5, 'relationships', ARRAY['dating', 'confessions', 'past_relationships'], 'chaos', NULL, true),

-- Action card
('Call or text the last person you dated and say "I was thinking about you." Show the group the screenshot.', 'action', 4, 'relationships', ARRAY['dating', 'dares', 'past_relationships'], 'spicy', NULL, true),

-- ============================================================
-- CATEGORY: memories
-- ============================================================

-- Intensity 1
('What''s your happiest childhood memory involving food?', 'question', 1, 'memories', ARRAY['childhood', 'food'], 'family', NULL, true),
('What Filipino fiesta memory will you never forget?', 'question', 1, 'memories', ARRAY['culture', 'celebrations'], 'icebreaker', NULL, true),
('What was your go-to merienda growing up?', 'question', 1, 'memories', ARRAY['food', 'childhood'], 'family', NULL, true),

-- Intensity 2
('What''s the most embarrassing thing that happened to you in school?', 'question', 2, 'memories', ARRAY['school', 'embarrassment'], 'barkada', NULL, true),
('What''s a Pinoy childhood game you secretly miss playing?', 'question', 2, 'memories', ARRAY['childhood', 'nostalgia'], 'barkada', NULL, true),
('What''s the funniest tito/tita moment from a family reunion?', 'question', 2, 'memories', ARRAY['family', 'humor'], 'barkada', NULL, false),

-- Intensity 3
('What''s something you did as a teen that your parents still don''t know about?', 'question', 3, 'memories', ARRAY['secrets', 'family'], 'spicy', NULL, true),
('What''s a memory from this barkada that you''ll never forget?', 'question', 3, 'memories', ARRAY['friends', 'nostalgia'], 'barkada', NULL, true),

-- Intensity 4
('What''s the worst inuman memory you have with this group?', 'question', 4, 'memories', ARRAY['drinking', 'friends'], 'spicy', NULL, true),

-- Intensity 5
('What memory still keeps you up at night with cringe?', 'question', 5, 'memories', ARRAY['embarrassment', 'vulnerability'], 'chaos', NULL, true),

-- Action card
('Recreate a pose from your most embarrassing childhood photo. The group guesses the story.', 'action', 2, 'memories', ARRAY['childhood', 'challenge', 'humor'], 'barkada', NULL, false),

-- ============================================================
-- CATEGORY: confessions
-- ============================================================

-- Intensity 1
('What small lie do you tell people all the time?', 'question', 1, 'confessions', ARRAY['honesty', 'humor'], 'icebreaker', NULL, true),
('What''s a guilty pleasure song you''d never admit to liking?', 'question', 1, 'confessions', ARRAY['music', 'guilty_pleasures'], 'icebreaker', NULL, true),

-- Intensity 2
('What''s something you pretend to like but secretly hate?', 'question', 2, 'confessions', ARRAY['honesty', 'opinions'], 'barkada', NULL, true),
('Have you ever talked bad about someone in this group? No names needed.', 'question', 2, 'confessions', ARRAY['friends', 'honesty'], 'barkada', NULL, true),
('What''s the pettiest thing you''ve ever done and gotten away with?', 'question', 2, 'confessions', ARRAY['honesty', 'humor'], 'barkada', NULL, true),

-- Intensity 3
('What''s the biggest secret you''re keeping from your family?', 'question', 3, 'confessions', ARRAY['family', 'secrets'], 'spicy', NULL, true),
('Confess something you did that you never apologized for.', 'question', 3, 'confessions', ARRAY['honesty', 'guilt'], 'spicy', NULL, true),

-- Intensity 4
('What''s the most embarrassing thing on your phone right now?', 'question', 4, 'confessions', ARRAY['secrets', 'embarrassment'], 'spicy', NULL, true),
('What have you done drunk that you''ve never told anyone?', 'question', 4, 'confessions', ARRAY['drinking', 'secrets'], 'spicy', NULL, true),

-- Intensity 5
('What''s the worst thing you''ve done that no one in this room knows about?', 'question', 5, 'confessions', ARRAY['secrets', 'vulnerability'], 'chaos', NULL, true),

-- Action card
('Open your gallery and show the group the last meme you saved. No scrolling.', 'action', 2, 'confessions', ARRAY['humor', 'challenge'], 'barkada', NULL, true);

-- ============================================================
-- CATEGORY: dares
-- ============================================================

INSERT INTO cards (text, card_type, intensity, category, topics, audience_type, deck_id, is_curated) VALUES

-- Intensity 1
('Do your best impression of a teleserye villain. Commit to it.', 'action', 1, 'dares', ARRAY['acting', 'humor'], 'icebreaker', NULL, true),
('Speak only Filipino for the next 3 rounds. No English.', 'action', 1, 'dares', ARRAY['language', 'challenge'], 'family', NULL, true),

-- Intensity 2
('Do a TikTok dance. The group picks which one.', 'question', 2, 'dares', ARRAY['dancing', 'social_media'], 'barkada', NULL, false),
('Let the group post one story on your Instagram account.', 'action', 2, 'dares', ARRAY['social_media', 'trust'], 'barkada', NULL, true),
('Call a random contact and sing them "Torete" for 10 seconds.', 'action', 2, 'dares', ARRAY['singing', 'humor'], 'barkada', NULL, true),

-- Intensity 3
('Let someone in the group send one text from your phone to anyone.', 'action', 3, 'dares', ARRAY['trust', 'phones'], 'spicy', NULL, true),
('Post a selfie right now with no filter and no retake. Caption it "Living my best life."', 'action', 3, 'dares', ARRAY['social_media', 'confidence'], 'barkada', NULL, true),

-- Intensity 4
('DM your crush "hey" right now. Show the group.', 'action', 4, 'dares', ARRAY['dating', 'courage'], 'spicy', NULL, true),
('Read aloud the last 5 messages in your most recent chat.', 'action', 4, 'dares', ARRAY['privacy', 'trust'], 'spicy', NULL, true),

-- Intensity 5
('Let the group go through your search history for 30 seconds.', 'action', 5, 'dares', ARRAY['privacy', 'trust', 'embarrassment'], 'chaos', NULL, true),

-- Action card
('Do 10 push-ups or take {shot}. Your choice.', 'action', 3, 'dares', ARRAY['physical', 'drinking', 'challenge'], 'barkada', NULL, true),

-- ============================================================
-- CATEGORY: hypotheticals
-- ============================================================

-- Intensity 1
('If you could eat only one Filipino dish for the rest of your life, what is it?', 'question', 1, 'hypotheticals', ARRAY['food', 'choices'], 'family', NULL, true),
('If you could live anywhere in the Philippines, where would you go?', 'question', 1, 'hypotheticals', ARRAY['travel', 'lifestyle'], 'icebreaker', NULL, true),
('If you could swap lives with any Filipino celebrity for a day, who?', 'question', 1, 'hypotheticals', ARRAY['celebrities', 'fantasy'], 'icebreaker', NULL, true),

-- Intensity 2
('If you had to delete all socmed except one app, which survives?', 'question', 2, 'hypotheticals', ARRAY['social_media', 'choices'], 'barkada', NULL, true),
('If you could relive one night with this barkada, which one?', 'question', 2, 'hypotheticals', ARRAY['friends', 'nostalgia'], 'barkada', NULL, true),

-- Intensity 3
('If you had to marry someone in this room, who and why?', 'question', 3, 'hypotheticals', ARRAY['friends', 'romance'], 'spicy', NULL, true),
('If you could read one person''s mind here for 24 hours, who?', 'question', 3, 'hypotheticals', ARRAY['friends', 'curiosity'], 'barkada', NULL, true),

-- Intensity 4
('If you had to kiss one person in this room to save the world, who?', 'question', 4, 'hypotheticals', ARRAY['friends', 'romance', 'sexual_content'], 'spicy', NULL, true),
('If you could erase one person from your past completely, would you?', 'question', 4, 'hypotheticals', ARRAY['past_relationships', 'deep'], 'spicy', NULL, true),

-- Intensity 5
('If you could get away with one illegal thing, what would you do?', 'question', 5, 'hypotheticals', ARRAY['controversial', 'honesty'], 'chaos', NULL, true),

-- Action card
('The group gives you a scenario. Act it out in 15 seconds.', 'action', 2, 'hypotheticals', ARRAY['acting', 'challenge', 'humor'], 'barkada', NULL, true),

-- ============================================================
-- CATEGORY: controversial
-- ============================================================

-- Intensity 2
('Is it okay to check your partner''s phone if you suspect something?', 'question', 2, 'controversial', ARRAY['relationships', 'trust', 'opinions'], 'barkada', NULL, true),
('Should parents have a say in how their grown kids spend money?', 'question', 2, 'controversial', ARRAY['family', 'money'], 'barkada', NULL, true),

-- Intensity 3
('Is the eldest sibling always the one who sacrifices the most?', 'question', 3, 'controversial', ARRAY['family', 'opinions'], 'barkada', NULL, true),
('Is it worse to cheat emotionally or physically?', 'question', 3, 'controversial', ARRAY['relationships', 'opinions'], 'spicy', NULL, true),
('Is it smart to let your tita set you up with someone?', 'question', 3, 'controversial', ARRAY['family', 'dating', 'culture'], 'barkada', NULL, false),

-- Intensity 4
('Is it okay to cut off family if they''re toxic?', 'question', 4, 'controversial', ARRAY['family', 'mental_health', 'values'], 'spicy', NULL, true),
('Should you tell a friend if their partner is cheating?', 'question', 4, 'controversial', ARRAY['friends', 'relationships', 'honesty'], 'spicy', NULL, true),

-- Intensity 5
('What''s an opinion you have that would make this group hate you?', 'question', 5, 'controversial', ARRAY['opinions', 'controversy'], 'chaos', NULL, true),
('Money or love? Be honest, no performative answers.', 'question', 5, 'controversial', ARRAY['money', 'love', 'values'], 'chaos', NULL, true),

-- Action card
('Pick the most controversial opinion you hold. The group debates you for 1 minute and you cannot back down.', 'action', 3, 'controversial', ARRAY['opinions', 'debate', 'challenge'], 'spicy', NULL, false);

-- ============================================================
-- CATEGORY: roasts
-- ============================================================

INSERT INTO cards (text, card_type, intensity, category, topics, audience_type, deck_id, is_curated) VALUES

-- Intensity 2
('What''s one thing about the person to your left that lowkey annoys you?', 'question', 2, 'roasts', ARRAY['friends', 'humor'], 'barkada', NULL, true),
('Roast someone''s fashion sense in this group. Keep it friendly.', 'question', 2, 'roasts', ARRAY['fashion', 'humor', 'physical_appearance'], 'barkada', NULL, true),

-- Intensity 3
('Who in this group has the most chaotic energy? Explain.', 'question', 3, 'roasts', ARRAY['friends', 'humor'], 'barkada', NULL, true),
('Rate the person across from you like a Grab driver: stars and a short review.', 'question', 3, 'roasts', ARRAY['friends', 'humor'], 'barkada', NULL, true),
('Who here would survive the least time on a deserted island? Why?', 'question', 3, 'roasts', ARRAY['friends', 'humor'], 'barkada', NULL, true),

-- Intensity 4
('What''s one thing everyone thinks about someone here but no one says?', 'question', 4, 'roasts', ARRAY['friends', 'honesty'], 'spicy', NULL, false),
('Roast someone''s dating history in 3 sentences or less.', 'question', 4, 'roasts', ARRAY['dating', 'humor', 'past_relationships'], 'spicy', NULL, true),
('Who here gives main character energy but is actually an extra?', 'question', 4, 'roasts', ARRAY['friends', 'humor'], 'spicy', NULL, true),

-- Intensity 5
('Roast the person to your right with no filter. They cannot answer back.', 'question', 5, 'roasts', ARRAY['friends', 'roasts'], 'chaos', NULL, true),
('Who in this group peaked in high school? Defend your answer.', 'question', 5, 'roasts', ARRAY['friends', 'roasts', 'honesty'], 'chaos', NULL, true),

-- Action card
('Do your best impression of someone in this group. Everyone else guesses who.', 'action', 3, 'roasts', ARRAY['acting', 'humor', 'friends'], 'barkada', NULL, true),

-- ============================================================
-- CATEGORY: deep_philosophical
-- ============================================================

-- Intensity 1
('What makes you feel most like yourself?', 'question', 1, 'deep_philosophical', ARRAY['self_awareness', 'identity'], 'icebreaker', NULL, true),
('What''s one thing you wish people understood about you?', 'question', 1, 'deep_philosophical', ARRAY['vulnerability', 'identity'], 'icebreaker', NULL, true),

-- Intensity 2
('Do you think people can truly change, or nah?', 'question', 2, 'deep_philosophical', ARRAY['philosophy', 'growth'], 'barkada', NULL, true),
('What''s the hardest lesson your lolo or lola taught you?', 'question', 2, 'deep_philosophical', ARRAY['family', 'wisdom', 'culture'], 'barkada', NULL, true),
('What are you most afraid of that isn''t a physical thing?', 'question', 2, 'deep_philosophical', ARRAY['fears', 'vulnerability'], 'barkada', NULL, true),

-- Intensity 3
('If you died tomorrow, what would you regret not doing?', 'question', 3, 'deep_philosophical', ARRAY['death', 'purpose', 'vulnerability'], 'spicy', NULL, true),
('Do you think you''re living the life you actually want?', 'question', 3, 'deep_philosophical', ARRAY['purpose', 'self_awareness'], 'barkada', NULL, true),

-- Intensity 4
('What''s one thing about yourself you''re still trying to accept?', 'question', 4, 'deep_philosophical', ARRAY['vulnerability', 'growth', 'mental_health'], 'spicy', NULL, true),
('Who in your life do you owe an apology to? Will you ever give it?', 'question', 4, 'deep_philosophical', ARRAY['guilt', 'relationships', 'honesty'], 'spicy', NULL, true),

-- Intensity 5
('What part of you do you hide from everyone, even the people closest to you?', 'question', 5, 'deep_philosophical', ARRAY['secrets', 'vulnerability', 'identity'], 'chaos', NULL, true),

-- Action card
('Everyone closes their eyes. Say one thing you have never told this group out loud. Nobody opens their eyes until you are done.', 'action', 4, 'deep_philosophical', ARRAY['vulnerability', 'trust', 'honesty'], 'spicy', NULL, false);

-- ============================================================
-- ADDITIONAL CARDS FOR COVERAGE
-- (Ensure 100+ total and fill intensity gaps)
-- ============================================================

INSERT INTO cards (text, card_type, intensity, category, topics, audience_type, deck_id, is_curated) VALUES

-- hot_takes extras
('Rice is not optional. It is a human right. Agree or disagree?', 'question', 2, 'hot_takes', ARRAY['food', 'culture', 'opinions'], 'family', NULL, true),
('Long-distance relationships never work. Change my mind.', 'question', 3, 'hot_takes', ARRAY['relationships', 'opinions'], 'barkada', NULL, true),

-- relationships extras
('What is the most romantic thing someone has done for you, Pinoy style?', 'question', 1, 'relationships', ARRAY['love', 'romance', 'culture'], 'icebreaker', NULL, true),
('Is courtship still worth it, or is it outdated?', 'question', 2, 'relationships', ARRAY['dating', 'culture', 'opinions'], 'barkada', NULL, true),

-- memories extras
('What''s the scariest experience you had during a typhoon?', 'question', 2, 'memories', ARRAY['weather', 'childhood', 'culture'], 'barkada', NULL, true),
('What was your most memorable Christmas in the Philippines?', 'question', 1, 'memories', ARRAY['celebrations', 'family', 'culture'], 'family', NULL, true),

-- confessions extras
('What gossip did you spread that you feel bad about?', 'question', 3, 'confessions', ARRAY['friends', 'guilt', 'honesty'], 'spicy', NULL, true),
('What rule in your bahay did you always break growing up?', 'question', 1, 'confessions', ARRAY['family', 'childhood', 'humor'], 'family', NULL, true),

-- dares extras
('Speak in a different Filipino dialect for the next 2 rounds.', 'action', 1, 'dares', ARRAY['language', 'culture', 'challenge'], 'icebreaker', NULL, true),
('Let the group choose your next profile picture. You keep it for 24 hours.', 'action', 3, 'dares', ARRAY['social_media', 'trust'], 'spicy', NULL, true),

-- hypotheticals extras
('What ulam does your family cook best, and who cooks it?', 'question', 1, 'hypotheticals', ARRAY['food', 'culture', 'choices'], 'family', NULL, true),
('If this barkada had a reality TV show, what would the title be?', 'question', 2, 'hypotheticals', ARRAY['friends', 'humor'], 'barkada', NULL, false),

-- controversial extras
('Is it wrong to not give money to family if they always ask?', 'question', 3, 'controversial', ARRAY['family', 'money', 'culture'], 'barkada', NULL, true),
('Should you stay friends with an ex, or is that playing with fire?', 'question', 2, 'controversial', ARRAY['dating', 'past_relationships', 'opinions'], 'barkada', NULL, true),

-- roasts extras
('Who in this group has the worst taste in music? Defend your answer.', 'question', 2, 'roasts', ARRAY['music', 'humor', 'friends'], 'barkada', NULL, true),
('Rate how well each person here haggles at the market, from 1 to 10.', 'question', 3, 'roasts', ARRAY['humor', 'culture', 'friends'], 'barkada', NULL, true),

-- deep_philosophical extras
('What Filipino value do you carry that shapes who you are?', 'question', 1, 'deep_philosophical', ARRAY['culture', 'identity', 'values'], 'family', NULL, true),
('What does "success" actually mean to you, not your parents'' definition?', 'question', 3, 'deep_philosophical', ARRAY['purpose', 'family', 'career'], 'barkada', NULL, true),

-- More family-friendly cards across categories
('What''s the best Filipino street food and why?', 'question', 1, 'hot_takes', ARRAY['food', 'culture'], 'family', NULL, true),
('Would you rather have unlimited sinigang or unlimited lechon?', 'question', 1, 'hypotheticals', ARRAY['food', 'culture', 'choices'], 'family', NULL, true),
('What''s one tradition from your family that you''ll pass on?', 'question', 1, 'deep_philosophical', ARRAY['family', 'culture', 'traditions'], 'family', NULL, true),
('What''s the funniest baon (packed lunch) you ever brought to school?', 'question', 1, 'memories', ARRAY['food', 'school', 'childhood'], 'family', NULL, false),
('Pick an animal for each person in this group and say why.', 'question', 1, 'roasts', ARRAY['friends', 'humor'], 'icebreaker', NULL, false),

-- More barkada-level cards
('Who in this group would you trust with your phone unlocked for 5 minutes?', 'question', 2, 'confessions', ARRAY['friends', 'trust'], 'barkada', NULL, true),
('What is the most high-maintenance thing about you?', 'question', 2, 'confessions', ARRAY['self_awareness', 'humor', 'culture'], 'barkada', NULL, true),
('If you had to be stuck in traffic with one person from this group for 3 hours, who?', 'question', 2, 'hypotheticals', ARRAY['friends', 'choices'], 'barkada', NULL, true),
('Who in this group gives the best advice? Who gives the worst?', 'question', 2, 'roasts', ARRAY['friends', 'humor'], 'barkada', NULL, true),

-- More spicy/chaos cards
('Who here has the biggest gap between their online self and their real self?', 'question', 4, 'roasts', ARRAY['social_media', 'friends', 'honesty'], 'spicy', NULL, true),
('If someone paid you ₱1 million to never talk to one person in this room again, who would it be?', 'question', 4, 'hypotheticals', ARRAY['money', 'friends', 'choices'], 'spicy', NULL, true),
('What is your biggest "almost", something that almost happened but did not?', 'question', 3, 'confessions', ARRAY['regret', 'vulnerability'], 'spicy', NULL, true),
('What conversation are you avoiding with someone in this room?', 'question', 5, 'confessions', ARRAY['friends', 'honesty', 'vulnerability'], 'chaos', NULL, true),
('Rank this barkada by who you would call first in an emergency. Be honest.', 'question', 4, 'roasts', ARRAY['friends', 'honesty', 'trust'], 'spicy', NULL, true);

-- ============================================================
-- THINK HARD AND DEBATE (2026-12-17): life, work and future questions to think about, and debates
-- ============================================================

INSERT INTO cards (text, card_type, intensity, category, topics, audience_type, deck_id, is_curated) VALUES

('If you didn''t need to earn money, what would you do every day?', 'question', 2, 'deep_philosophical', ARRAY['career', 'self_awareness'], 'barkada', NULL, true),
('If you knew you couldn''t fail, what would you try?', 'question', 2, 'deep_philosophical', ARRAY['self_awareness'], 'barkada', NULL, true),
('If you could redo college or your first job, what would you change?', 'question', 2, 'deep_philosophical', ARRAY['career', 'school'], 'barkada', NULL, true),
('When did you last change your mind about something big?', 'question', 2, 'deep_philosophical', ARRAY['self_awareness', 'growth'], 'barkada', NULL, true),
('If your life were a book, what chapter are you on right now?', 'question', 2, 'deep_philosophical', ARRAY['self_awareness'], 'barkada', NULL, true),
('Would you rather be right, or be at peace?', 'question', 2, 'deep_philosophical', ARRAY['self_awareness', 'values'], 'barkada', NULL, true),
('What kind of tito or tita do you want to be someday? Are you on your way there?', 'question', 2, 'deep_philosophical', ARRAY['future', 'self_awareness'], 'barkada', NULL, true),
('When was the last time you did something for the first time?', 'question', 2, 'deep_philosophical', ARRAY['growth'], 'barkada', NULL, true),
('If all your social media disappeared tomorrow, what would you actually lose?', 'question', 2, 'deep_philosophical', ARRAY['social_media', 'identity'], 'barkada', NULL, true),
('Are you actually happy, or just used to it?', 'question', 3, 'deep_philosophical', ARRAY['self_awareness', 'purpose'], 'barkada', NULL, true),
('If your life stays exactly like this for 10 more years, are you okay with that?', 'question', 3, 'deep_philosophical', ARRAY['future', 'purpose'], 'barkada', NULL, true),
('What dream did you quietly give up on, and when?', 'question', 3, 'deep_philosophical', ARRAY['dreams', 'regret'], 'barkada', NULL, true),
('What are you most scared will happen to you by 40?', 'question', 3, 'deep_philosophical', ARRAY['future', 'fears'], 'barkada', NULL, true),
('If 10-year-old you saw you today, would they be proud?', 'question', 3, 'deep_philosophical', ARRAY['identity', 'childhood'], 'barkada', NULL, true),
('Do you love your job, or just the salary?', 'question', 3, 'deep_philosophical', ARRAY['work', 'career', 'money'], 'barkada', NULL, true),
('Who are you without your job, course or title?', 'question', 3, 'deep_philosophical', ARRAY['identity', 'career'], 'barkada', NULL, true),
('What decision have you been putting off for way too long?', 'question', 3, 'deep_philosophical', ARRAY['self_awareness'], 'barkada', NULL, true),
('When were you last actually happy, not just busy?', 'question', 3, 'deep_philosophical', ARRAY['self_awareness', 'work'], 'barkada', NULL, true),
('Whose life do you secretly envy, and why?', 'question', 3, 'deep_philosophical', ARRAY['honesty', 'envy'], 'barkada', NULL, true),
('What do you believe only because you were taught it?', 'question', 3, 'deep_philosophical', ARRAY['values', 'beliefs'], 'barkada', NULL, true),
('If AI takes your job in 5 years, what''s your plan?', 'question', 3, 'deep_philosophical', ARRAY['career', 'future'], 'barkada', NULL, true),
('Which of your parents'' habits are you scared of picking up?', 'question', 3, 'deep_philosophical', ARRAY['family', 'self_awareness'], 'barkada', NULL, true),
('What scares you more: failing, or succeeding and still not being happy?', 'question', 3, 'deep_philosophical', ARRAY['fears', 'purpose'], 'barkada', NULL, true),
('At what age did you think your life would be all figured out? Is it?', 'question', 3, 'deep_philosophical', ARRAY['future', 'purpose'], 'barkada', NULL, true),
('What do you keep telling yourself is fine when it isn''t?', 'question', 3, 'deep_philosophical', ARRAY['honesty', 'self_awareness'], 'barkada', NULL, true),
('Are you a better person now than you were five years ago?', 'question', 3, 'deep_philosophical', ARRAY['growth', 'self_awareness'], 'barkada', NULL, true),
('What dream did your parents have for you that you won''t fulfill?', 'question', 3, 'deep_philosophical', ARRAY['family', 'dreams'], 'barkada', NULL, true),
('What do you do only because you''re scared of being judged?', 'question', 3, 'deep_philosophical', ARRAY['self_awareness', 'fears'], 'barkada', NULL, true),
('If someone heard every thought you had yesterday, how embarrassed would you be?', 'question', 3, 'deep_philosophical', ARRAY['honesty', 'embarrassment'], 'barkada', NULL, true),
('If you had one year to fix your life, where would you start?', 'question', 3, 'deep_philosophical', ARRAY['purpose', 'future'], 'barkada', NULL, true),
('What''s your biggest fear for the Philippines in the next 20 years?', 'question', 3, 'deep_philosophical', ARRAY['politics', 'future'], 'barkada', NULL, true),
('Who''s the hardest person for you to deal with, and what does that say about you?', 'question', 3, 'deep_philosophical', ARRAY['self_awareness', 'relationships'], 'barkada', NULL, true),
('What kind of friend are you, honestly? What answer would you hate to hear from your barkada?', 'question', 3, 'deep_philosophical', ARRAY['friends', 'honesty'], 'barkada', NULL, true),
('Which version of yourself are you showing tonight?', 'question', 3, 'deep_philosophical', ARRAY['identity', 'honesty'], 'barkada', NULL, true),
('What "safe" decision do you quietly regret?', 'question', 3, 'deep_philosophical', ARRAY['regret', 'career'], 'barkada', NULL, true),
('At work, what are you putting up with that you shouldn''t be?', 'question', 3, 'deep_philosophical', ARRAY['work', 'career'], 'barkada', NULL, true),
('Where will this barkada be in 10 years? Will we still be together?', 'question', 3, 'deep_philosophical', ARRAY['friends', 'future'], 'barkada', NULL, true),
('What do you believe right now that you might be wrong about?', 'question', 3, 'deep_philosophical', ARRAY['beliefs', 'growth'], 'barkada', NULL, true),
('Who''s going to take care of you when you''re old?', 'question', 4, 'deep_philosophical', ARRAY['future', 'family'], 'barkada', NULL, true),
('What do you do every day that you know is slowly ruining you?', 'question', 4, 'deep_philosophical', ARRAY['habits', 'mental_health'], 'barkada', NULL, true),
('What are you most afraid to find out about yourself?', 'question', 4, 'deep_philosophical', ARRAY['fears', 'vulnerability'], 'barkada', NULL, true),
('If you lost your job tomorrow, how many months would you last?', 'question', 4, 'deep_philosophical', ARRAY['money', 'work'], 'barkada', NULL, true),
('Do you really want kids, or is that just what''s expected of you?', 'question', 4, 'deep_philosophical', ARRAY['family', 'future'], 'barkada', NULL, true),
('If you died tonight, what would you regret not telling someone?', 'question', 4, 'deep_philosophical', ARRAY['death', 'regret'], 'barkada', NULL, true),
('What sacrifice for your family do you secretly regret?', 'question', 4, 'deep_philosophical', ARRAY['family', 'regret'], 'barkada', NULL, true),
('Who are you slowly losing, and just letting it happen?', 'question', 4, 'deep_philosophical', ARRAY['friends', 'relationships'], 'barkada', NULL, true),
('What do you buy so you don''t have to feel something?', 'question', 4, 'deep_philosophical', ARRAY['money', 'mental_health'], 'barkada', NULL, true),
('Which is scarier: growing old alone, or growing old with the wrong person?', 'question', 4, 'deep_philosophical', ARRAY['relationships', 'future'], 'barkada', NULL, true),
('How many more Christmases do you think you''ll get with your parents?', 'question', 4, 'deep_philosophical', ARRAY['family', 'death'], 'barkada', NULL, true),
('What question are you hoping nobody asks you tonight?', 'question', 4, 'deep_philosophical', ARRAY['vulnerability', 'honesty'], 'barkada', NULL, true),
('What truth are you afraid the person closest to you would say about you?', 'question', 4, 'deep_philosophical', ARRAY['vulnerability', 'relationships'], 'barkada', NULL, true),
('Double the salary, but half the time with your family. Would you take it?', 'question', 4, 'hypotheticals', ARRAY['money', 'family', 'career'], 'barkada', NULL, true),
('Your life has a reset button, but you''d lose everyone you know. Do you press it?', 'question', 4, 'hypotheticals', ARRAY['choices', 'relationships'], 'barkada', NULL, true),
('What can''t you forgive yourself for?', 'question', 5, 'deep_philosophical', ARRAY['guilt', 'vulnerability'], 'barkada', NULL, true),
('Tabo or bidet? Defend your answer.', 'question', 2, 'controversial', ARRAY['opinions', 'culture'], 'barkada', NULL, true),
('Ketchup or gravy on fried chicken? You can''t say both.', 'question', 2, 'controversial', ARRAY['food', 'opinions'], 'barkada', NULL, true),
('Is it okay to wear tsinelas (slippers) to the mall?', 'question', 2, 'controversial', ARRAY['opinions', 'culture'], 'barkada', NULL, true),
('Should you tip your Grab rider even if it''s not required?', 'question', 1, 'controversial', ARRAY['money', 'opinions'], 'barkada', NULL, true),
('Should videoke be banned after 10 PM?', 'question', 2, 'controversial', ARRAY['culture', 'opinions'], 'barkada', NULL, true),
('Does Christmas really start in September?', 'question', 2, 'controversial', ARRAY['celebrations', 'culture'], 'barkada', NULL, true),
('Your 13th month pay: save it or enjoy it?', 'question', 2, 'controversial', ARRAY['money', 'work'], 'barkada', NULL, true),
('Who has it harder, students or employees?', 'question', 1, 'controversial', ARRAY['school', 'work'], 'barkada', NULL, true),
('The store gave you too much change. Do you give it back?', 'question', 2, 'controversial', ARRAY['money', 'values'], 'barkada', NULL, true),
('Should fireworks be banned on New Year''s Eve?', 'question', 2, 'controversial', ARRAY['celebrations', 'opinions'], 'barkada', NULL, true),
('Do you have to give up your MRT seat even if you''re exhausted from work?', 'question', 2, 'controversial', ARRAY['commute', 'values'], 'barkada', NULL, true),
('Should the bill be split evenly even if people ordered different things?', 'question', 2, 'controversial', ARRAY['money', 'friends'], 'barkada', NULL, true),
('Birthdays: should the celebrant treat everyone, or should the barkada treat the celebrant?', 'question', 2, 'controversial', ARRAY['money', 'friends'], 'barkada', NULL, true),
('Should whoever asked pay on the first date?', 'question', 2, 'controversial', ARRAY['dating', 'money'], 'barkada', NULL, true),
('Is it rude to never reply in the family group chat?', 'question', 2, 'controversial', ARRAY['family', 'opinions'], 'barkada', NULL, true),
('Should godparents give money every Christmas until the kid turns 18?', 'question', 2, 'controversial', ARRAY['money', 'celebrations'], 'barkada', NULL, true),
('Is it okay to skip the family reunion if you really don''t want to go?', 'question', 2, 'controversial', ARRAY['family', 'values'], 'barkada', NULL, true),
('A friend who owes you money just posted their Boracay trip. Can you ask for it in the comments?', 'question', 2, 'controversial', ARRAY['money', 'friends'], 'barkada', NULL, true),
('Is it okay to unfriend a relative who keeps sharing fake news?', 'question', 2, 'controversial', ARRAY['family', 'social_media'], 'barkada', NULL, true),
('Should mandatory ROTC come back?', 'question', 2, 'controversial', ARRAY['politics', 'school'], 'barkada', NULL, true),
('What matters more, a diploma or street smarts?', 'question', 2, 'controversial', ARRAY['career', 'school'], 'barkada', NULL, true),
('Should parents post their kids'' faces on social media?', 'question', 2, 'controversial', ARRAY['family', 'social_media'], 'barkada', NULL, true),
('Is it smarter to rent forever than to take a loan for a house?', 'question', 2, 'controversial', ARRAY['money', 'opinions'], 'barkada', NULL, true),
('Should we drop "Ma''am" and "Sir" at work?', 'question', 2, 'controversial', ARRAY['work', 'culture'], 'barkada', NULL, true),
('Is it okay to use AI for homework or work?', 'question', 2, 'controversial', ARRAY['school', 'work'], 'barkada', NULL, true),
('Is it okay to resign without another job lined up?', 'question', 2, 'controversial', ARRAY['career', 'money'], 'barkada', NULL, true),
('Hustle culture: hard work or nonsense?', 'question', 2, 'controversial', ARRAY['work', 'opinions'], 'barkada', NULL, true),
('Is it wrong to come home from abroad without gifts for everyone?', 'question', 2, 'controversial', ARRAY['family', 'culture'], 'barkada', NULL, true),
('Do lolos and lolas raise kids better than parents do?', 'question', 2, 'controversial', ARRAY['family', 'opinions'], 'barkada', NULL, true),
('Should an adult child living at home still have a curfew?', 'question', 2, 'controversial', ARRAY['family', 'values'], 'barkada', NULL, true),
('Is it okay to call in sick when you''re not actually sick?', 'question', 2, 'controversial', ARRAY['work', 'honesty'], 'barkada', NULL, true),
('Go abroad for the money, or stay in the Philippines with your family?', 'question', 3, 'controversial', ARRAY['career', 'family', 'money'], 'barkada', NULL, true),
('Are kids really their parents'' retirement plan?', 'question', 3, 'controversial', ARRAY['family', 'money'], 'barkada', NULL, true),
('Should divorce be legal in the Philippines?', 'question', 3, 'controversial', ARRAY['politics', 'relationships'], 'barkada', NULL, true),
('Should the death penalty come back?', 'question', 4, 'controversial', ARRAY['politics', 'death'], 'barkada', NULL, true),
('Should the voting age be lowered to 16?', 'question', 3, 'controversial', ARRAY['politics'], 'barkada', NULL, true),
('Should medical marijuana be legal in the Philippines?', 'question', 3, 'controversial', ARRAY['politics'], 'barkada', NULL, true),
('Do you need a church wedding for it to count as a real wedding?', 'question', 3, 'controversial', ARRAY['religion', 'relationships'], 'barkada', NULL, true),
('Is it okay to live in before marriage?', 'question', 3, 'controversial', ARRAY['religion', 'relationships'], 'barkada', NULL, true),
('Should couples sign a prenup before getting married?', 'question', 3, 'controversial', ARRAY['money', 'relationships'], 'barkada', NULL, true),
('Should married couples each have money the other doesn''t know about?', 'question', 3, 'controversial', ARRAY['money', 'relationships'], 'barkada', NULL, true),
('Is it okay to have a best friend of the opposite sex when you''re in a relationship?', 'question', 3, 'controversial', ARRAY['relationships', 'trust'], 'barkada', NULL, true),
('Is there an age gap that''s too big? How many years?', 'question', 3, 'controversial', ARRAY['relationships', 'dating'], 'barkada', NULL, true),
('Can you forgive someone who cheated once?', 'question', 3, 'controversial', ARRAY['relationships', 'trust'], 'barkada', NULL, true),
('Is it okay to use a connection to get a job?', 'question', 3, 'controversial', ARRAY['career', 'values'], 'barkada', NULL, true),
('Is it okay to spank kids as discipline?', 'question', 3, 'controversial', ARRAY['family', 'values'], 'barkada', NULL, true),
('At an inuman, is it ever okay to pressure someone who said no?', 'question', 3, 'controversial', ARRAY['drinking', 'values'], 'barkada', NULL, true),
('Do looks matter more than personality at the start of a relationship?', 'question', 3, 'controversial', ARRAY['dating', 'physical_appearance'], 'barkada', NULL, true);
