-- 049: 40 new cards for the Lovers deck. Run after 048 and after the app update is live. Safe to run twice.
-- The same cards ship in src/lib/data/only-cards.ts. Only new rows are added, nothing else changes.
insert into public.cards (id, kind, card_type, intensity, category, topics, extra, text, status, source, reviewed_at)
select split_part(l, '|', 1), split_part(l, '|', 2), case split_part(l, '|', 3) when 'q' then 'question' else 'action' end, split_part(l, '|', 4)::smallint,
       split_part(l, '|', 5), string_to_array(split_part(l, '|', 6), ' '), split_part(l, '|', 7)::jsonb, split_part(l, '|', 8), 'approved', 'seed', now()
from string_to_table($c$only-lovers-01|truth|q|2|relationships|dating|{"only":"lovers"}|What is the smallest thing someone did that made you fall for them?
only-lovers-02|truth|q|2|relationships|dating|{"only":"lovers"}|What do you notice first when you like someone?
only-lovers-03|truth|q|2|relationships|dating|{"only":"lovers"}|What is a green flag nobody talks about?
only-lovers-04|truth|q|3|memories|dating past_relationships|{"only":"lovers"}|What song reminds you of one person, and who is it?
only-lovers-05|truth|q|3|memories|dating|{"only":"lovers"}|What is the sweetest message you have ever kept?
only-lovers-06|truth|q|2|memories|dating past_relationships|{"only":"lovers"}|Who was your first crush, and where are they now?
only-lovers-07|truth|q|4|confessions|dating past_relationships|{"only":"lovers"}|What is the most effort you put into someone who was never yours?
only-lovers-08|truth|q|2|relationships|dating friends|{"only":"lovers"}|How do your friends know when you have a crush?
only-lovers-09|truth|q|3|relationships|dating|{"only":"lovers"}|What small habit would make you want to marry someone?
only-lovers-10|truth|q|2|hypotheticals|dating money|{"only":"lovers"}|Plan your perfect date with only ₱500.
only-lovers-11|truth|q|2|memories|dating past_relationships|{"only":"lovers"}|What is the best gift you got from someone you liked?
only-lovers-12|truth|q|3|relationships|dating|{"only":"lovers"}|What do you want to be better at in love?
only-lovers-13|truth|q|3|memories|family|{"only":"lovers"}|What did your parents teach you about love without saying it?
only-lovers-14|truth|q|3|confessions|dating|{"only":"lovers"}|What is the longest you have liked someone in secret?
only-lovers-15|truth|q|2|relationships|dating|{"only":"lovers","everyone":true}|Describe your type in three words.
only-lovers-16|truth|q|2|memories|dating|{"only":"lovers","everyone":true}|How old were you when you had your first crush?
only-lovers-17|truth|q|2|relationships|dating|{"only":"lovers","everyone":true}|What will you never share with a partner: your food, your password or your blanket?
only-lovers-18|truth|q|2|relationships|dating|{"only":"lovers","everyone":true}|What do you do that shows you care, without saying it?
only-lovers-19|truth|q|3|relationships|dating|{"only":"lovers","everyone":true,"ask":"agree"}|The one who loves less has more power.
only-lovers-20|truth|q|3|relationships|dating past_relationships|{"only":"lovers","everyone":true,"ask":"agree"}|You can stay close friends with an ex.
only-lovers-21|truth|q|3|relationships|dating|{"only":"lovers","everyone":true,"ask":"agree"}|A little jealousy is a good sign.
only-lovers-22|truth|q|3|relationships|dating|{"only":"lovers","everyone":true,"ask":"agree"}|Couples should know each other's phone passwords.
only-lovers-23|truth|q|3|relationships|dating|{"only":"lovers","everyone":true,"ask":"agree"}|Long distance only works if there is an end date.
only-lovers-24|truth|q|2|relationships|dating money|{"only":"lovers","everyone":true,"ask":"agree"}|Whoever asks for the first date should pay for it.
only-lovers-25|truth|q|2|relationships|dating|{"only":"lovers","everyone":true,"ask":"rather"}|Someone who texts all day, or someone who calls once and means it?
only-lovers-26|truth|q|2|relationships|dating|{"only":"lovers","everyone":true,"ask":"rather"}|A partner who cooks, or a partner who plans every trip?
only-lovers-27|truth|q|2|relationships|dating|{"only":"lovers","everyone":true,"ask":"rather"}|Flowers in front of everyone, or a letter nobody else sees?
only-lovers-28|truth|q|3|hypotheticals|dating|{"only":"lovers","everyone":true,"ask":"rather"}|Know everyone who ever had a crush on you, or never find out?
only-lovers-29|dare|a|2|dares|friends|{"only":"lovers"}|Look the player on your right in the eye and give them the best compliment you can.
only-lovers-30|dare|a|3|dares|dating|{"only":"lovers"}|Make up a pickup line for the player across from you. Say it with a straight face.
only-lovers-31|dare|a|3|dares|dating|{"only":"lovers"}|Propose to the player on your left. Use anything on the table as the ring.
only-lovers-32|dare|a|3|dares|dating|{"only":"lovers"}|Tell the group how you would ask the player on your left on a date.
only-lovers-33|dare|a|4|dares|dating|{"only":"lovers","penalty":2}|Read out the last sweet message you sent. The name stays secret.
only-lovers-34|dare|a|3|dares|dating past_relationships|{"only":"lovers"}|Act out a teleserye breakup with the player on your right for 30 seconds.
only-lovers-35|dare|a|3|dares|dating|{"only":"lovers"}|Pick a player and hold eye contact for 20 seconds. Whoever laughs first takes {shot}.
only-lovers-36|bottle|a|2|dares|friends|{"only":"lovers","people":{"min":3,"max":null}}|Spin the bottle. Tell that player what makes them easy to love.
only-lovers-37|bottle|a|3|dares|dating|{"only":"lovers","people":{"min":3,"max":null}}|Spin the bottle. That player picks someone here for you. Describe your first date with them.
only-lovers-38|vote|a|3|dares|dating past_relationships|{"only":"lovers","tool":{"seconds":3},"people":{"min":3,"max":null}}|Who here falls in love the fastest? The winner tells us about the last time.
only-lovers-39|coin|a|3|dares|dating past_relationships|{"only":"lovers","outcomes":["Heads: tell us their best quality.","Tails: tell us why it did not happen."]}|Flip the coin and think of your last crush.
only-lovers-40|dice|a|2|dares|dating|{"only":"lovers","tool":{"dice":1}}|Roll the die. Say that many things you look for in a partner.$c$, E'\n') l
on conflict (id) do nothing;

insert into public.card_decks (card_id, deck_id) select c.id, 'lovers' from public.cards c where c.id like 'only-lovers-%' and c.status = 'approved' on conflict do nothing;
