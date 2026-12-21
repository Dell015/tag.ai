-- 042 (2026-12-21): own decks instead of paying per card (D95).
-- Decks are shop items (kind 'deck'): buy_shop_item unlocks one for good, using the coins players already have.
-- Before that, every deck gives 30 free starter cards (worked out in the app). Online games no longer need a pot.
alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind in ('deck', 'tool', 'pack', 'frame', 'back', 'theme'));

insert into public.shop_items (id, kind, name, price, description, value, adult, active) values
  ('deck-life', 'deck', 'Life', 50, 'Work, money, dreams and growing up.', 'life', false, true),
  ('deck-deep', 'deck', 'Deep', 50, 'Honest, slow questions about what matters.', 'deep', false, true),
  ('deck-barkada', 'deck', 'Barkada', 50, 'Banter, roasts and dares for the squad.', 'barkada', false, true),
  ('deck-lovers', 'deck', 'Lovers', 50, 'Love, trust and what you never said.', 'lovers', false, true),
  ('deck-spicy', 'deck', 'Spicy', 50, 'High heat from the first card.', 'spicy', false, true),
  ('deck-adult', 'deck', 'Adult', 80, 'Flirty to frank, for adults only.', 'adult', true, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, price = excluded.price,
  description = excluded.description, value = excluded.value, adult = excluded.adult, active = excluded.active;

-- Online start: same checks as 023 minus the pot (there is no pot any more).
create or replace function public.start_game(p_code text, p_phone uuid, p_queue jsonb, p_state jsonb, p_view jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.rooms%rowtype; phone uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into r from public.rooms where code = upper(p_code) for update;
  if not found or r.host_id <> uid then raise exception 'Only the host can start the game' using errcode = '42501'; end if;
  if r.data ->> 'status' <> 'lobby' then raise exception 'The game already started.' using errcode = '55000'; end if;
  if p_queue is null or p_state is null or octet_length(p_queue::text) > 800000 or octet_length(p_state::text) > 100000 or octet_length(coalesce(p_view, '{}'::jsonb)::text) > 4000 then
    raise exception 'Game data is too large' using errcode = '22023';
  end if;
  phone := coalesce(p_phone, uid);
  if not exists (select 1 from public.room_members where code = r.code and user_id = phone) then
    raise exception 'That player is not in the room' using errcode = '22023';
  end if;
  update public.rooms set data = jsonb_set(data, '{status}', '"active"'::jsonb), game_phone = phone, game_view = p_view,
         game_state = p_state, game_queue = p_queue, game_seq = 1, game_pushed_at = now(), version = version + 1, updated_at = now()
   where code = r.code returning * into r;
  return private.room_view(r);
end $$;
