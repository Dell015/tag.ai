-- Intensity 1 cards of any category now belong to Icebreaker (decks.ts), so the 8 cards that sat in no deck get a row.
insert into public.card_decks (card_id, deck_id)
select id, 'icebreaker' from public.cards
where id in ('card-012','card-013','card-014','card-035','card-036','card-102','card-107','card-122') and status = 'approved'
on conflict do nothing;
-- Near copy of another dice card: say what the number is.
update public.cards set text = 'Roll the die. Tonight, your number is your dare.' where id = 'play-adult-002';
