-- 050: the Monthly deck. Run after 048 (049 can come before or after). Safe to run twice.
--   In Admin, Monthly the owner picks 10 to 30 cards from the feed. They go live as one deck that is free for everyone.
--   When the next one goes live, the old cards move into the deck they were posted for and stay in the game.
--   The writers get coins once each and their name on the card. The first three decks also give a frame nobody can buy.
--   Cheers from accounts under 7 days old and from the writer do not count in the ranking. 18+ posts are left out.

insert into public.decks (id, name, blurb, price, ready, adult, includes_adult)
values ('monthly', 'Monthly', 'Cards written by players', 0, true, false, false)
on conflict (id) do update set name = excluded.name, blurb = excluded.blurb;

-- Not for sale: buy_shop_item only sells active items.
insert into public.shop_items (id, kind, name, price, description, value, active)
values ('frame-early', 'frame', 'Early contributor', 0, 'For writers in the first three Monthly decks.', 'early', false)
on conflict (id) do update set active = false, value = excluded.value, description = excluded.description;

create table if not exists private.monthly_editions (
  month date primary key check (extract(day from month) = 1),
  coins int not null check (coins between 0 and 300),
  at    timestamptz not null default now(),
  by    uuid references auth.users(id) on delete set null
);
alter table private.monthly_editions enable row level security;

create table if not exists private.monthly_cards (
  card_id   text primary key references public.cards(id) on delete cascade,
  month     date not null references private.monthly_editions(month) on delete cascade,
  post_id   uuid unique references public.posts(id) on delete set null,
  author_id uuid references public.profiles(id) on delete set null,
  home      text not null references public.decks(id)
);
create index if not exists monthly_cards_author on private.monthly_cards (author_id);
alter table private.monthly_cards enable row level security;

-- ─── The writer's name on the card ───────────────────────────────────────────
/** Puts the name on, changes it after a rename, and takes it off when the writer is blocked or leaves. */
create or replace function private.monthly_credit(p_author uuid, p_leaving boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare nick text;
begin
  if not p_leaving and not private.is_blocked(p_author) then select p.username into nick from public.profiles p where p.id = p_author; end if;
  update public.cards c set extra = case when nick is null then c.extra - 'by' else jsonb_set(c.extra, '{by}', to_jsonb(nick)) end
  from private.monthly_cards m where m.card_id = c.id and m.author_id = p_author and (c.extra ->> 'by') is distinct from nick;
end $$;

create or replace function private.monthly_credit_trigger() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'blocked' then perform private.monthly_credit(case when tg_op = 'DELETE' then old.user_id else new.user_id end); return null; end if;
  if tg_op = 'DELETE' then perform private.monthly_credit(old.id, true); return old; end if;
  perform private.monthly_credit(new.id); return null;
end $$;
drop trigger if exists monthly_rename on public.profiles;
create trigger monthly_rename after update of username on public.profiles for each row when (old.username is distinct from new.username) execute function private.monthly_credit_trigger();
drop trigger if exists monthly_leave on public.profiles;
create trigger monthly_leave before delete on public.profiles for each row execute function private.monthly_credit_trigger();
drop trigger if exists monthly_block on private.blocked;
create trigger monthly_block after insert or delete on private.blocked for each row execute function private.monthly_credit_trigger();

-- ─── Admin ───────────────────────────────────────────────────────────────────
/** One month: whether its deck is out, the deck that is live now, and the posts to pick from, best first. */
create or replace function public.admin_monthly(p_month date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m date; t0 timestamptz; t1 timestamptz; this_month date := date_trunc('month', now() at time zone 'Asia/Manila')::date;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  m := date_trunc('month', coalesce(p_month, (this_month - interval '1 month')::date))::date;
  t0 := m::timestamp at time zone 'Asia/Manila';
  t1 := (m + interval '1 month')::timestamp at time zone 'Asia/Manila';
  return jsonb_build_object(
    'month', m,
    'published', exists (select 1 from private.monthly_editions e where e.month = m),
    'editions', (select count(*) from private.monthly_editions),
    'last', (select max(e.month) from private.monthly_editions e),
    'live', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'text', c.text, 'by', c.extra ->> 'by') order by c.id)
      from public.cards c where c.status = 'approved' and c.extra ->> 'only' = 'monthly'), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(to_jsonb(q) order by q.older, q.counted desc, q.cheers desc, q."createdAt") from (
      select po.id, po.body, po.kind, po.deck_id as "deckId", coalesce(pr.username, 'Player') as name, po.created_at as "createdAt", po.created_at < t0 as older,
        (select count(*)::int from public.post_cheers c where c.post_id = po.id) as cheers,
        (select count(*)::int from public.post_cheers c join public.profiles cp on cp.id = c.user_id
          where c.post_id = po.id and c.user_id <> po.author_id and cp.created_at <= c.created_at - interval '7 days') as counted
      from public.posts po join public.profiles pr on pr.id = po.author_id
      where not po.hidden and po.deck_id <> 'adult' and po.created_at < t1 and not private.is_blocked(po.author_id)
        and not exists (select 1 from private.monthly_cards x where x.post_id = po.id)
      order by older, counted desc, cheers desc, po.created_at limit 100) q), '[]'::jsonb));
end $$;

/**
 * Puts a deck live. p_cards: [{"post": id, "text": "the words, fixed if needed", "topics": ["past_relationships"]}], in order.
 * All of it happens or none of it does.
 */
create or replace function public.admin_publish_monthly(p_month date, p_cards jsonb, p_coins int default 50) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m date := date_trunc('month', p_month)::date; label text; item jsonb; n int := 0; total int; po public.posts%rowtype; words text; tags text[]; cid text;
  who uuid; writers int := 0; early boolean; this_month date := date_trunc('month', now() at time zone 'Asia/Manila')::date;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if m is null or m > this_month then raise exception 'Pick a month that has started.' using errcode = '22023'; end if;
  if p_coins is null or p_coins < 0 or p_coins > 300 then raise exception 'Coins for each writer: 0 to 300.' using errcode = '22023'; end if;
  if jsonb_typeof(p_cards) is distinct from 'array' then raise exception 'Pick 10 to 30 cards.' using errcode = '22023'; end if;
  total := jsonb_array_length(p_cards);
  if total < 10 or total > 30 then raise exception 'Pick 10 to 30 cards.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('monthly', 0));
  if exists (select 1 from private.monthly_editions e where e.month >= m) then raise exception 'That month already has a deck, or a newer one does.' using errcode = 'P0001'; end if;
  label := to_char(m, 'FMMonth YYYY');

  -- Last month's cards go home: each joins the deck it was posted for, for good.
  update public.cards c set extra = jsonb_set(c.extra, '{only}', to_jsonb(x.home)) from private.monthly_cards x where x.card_id = c.id and c.extra ->> 'only' = 'monthly';
  delete from public.card_decks d where d.deck_id = 'monthly';
  insert into public.card_decks (card_id, deck_id) select x.card_id, x.home from private.monthly_cards x join public.cards c on c.id = x.card_id where c.status = 'approved' on conflict do nothing;

  insert into private.monthly_editions (month, coins, by) values (m, p_coins, auth.uid());
  for item in select value from jsonb_array_elements(p_cards) loop
    n := n + 1;
    if coalesce(item ->> 'post', '') !~ '^[0-9a-f-]{36}$' then raise exception 'Card % is not a post.', n using errcode = '22023'; end if;
    select * into po from public.posts q where q.id = (item ->> 'post')::uuid and not q.hidden and q.deck_id <> 'adult' for update;
    if not found or private.is_blocked(po.author_id) or exists (select 1 from private.monthly_cards x where x.post_id = po.id) then
      raise exception 'Card % can no longer be used. Load the list again.', n using errcode = 'P0001';
    end if;
    words := btrim(regexp_replace(coalesce(item ->> 'text', po.body), '\s+', ' ', 'g'));
    if char_length(words) < 15 or char_length(words) > 160 then raise exception 'Card %: 15 to 160 characters.', n using errcode = '22023'; end if;
    select coalesce(array_agg(distinct v), '{}') into tags from jsonb_array_elements_text(case when jsonb_typeof(item -> 'topics') = 'array' then item -> 'topics' else '[]'::jsonb end) v where v ~ '^[a-z_]{2,30}$';
    cid := 'month-' || to_char(m, 'YYYY-MM') || '-' || lpad(n::text, 2, '0');
    insert into public.cards (id, text, kind, card_type, intensity, category, topics, status, source, reviewed_at, reviewed_by, extra)
    values (cid, words, po.kind, case when po.kind = 'truth' then 'question' else 'action' end, 3, case when po.kind = 'truth' then 'confessions' else 'dares' end, tags, 'approved', 'suggestion', now(), auth.uid(),
      jsonb_build_object('only', 'monthly') || case when po.kind = 'bottle' then '{"people":{"min":3,"max":null}}'::jsonb else '{}'::jsonb end);
    insert into public.card_decks (card_id, deck_id) values (cid, 'monthly') on conflict do nothing;
    insert into private.monthly_cards (card_id, month, post_id, author_id, home)
    values (cid, m, po.id, po.author_id, case po.deck_id when 'icebreaker' then 'barkada' when 'family' then 'life' else po.deck_id end);
  end loop;

  early := (select count(*) from private.monthly_editions) <= 3;
  for who in select distinct x.author_id from private.monthly_cards x where x.month = m and x.author_id is not null loop
    perform private.monthly_credit(who);
    if early then insert into public.owned_items (user_id, item_id) values (who, 'frame-early') on conflict do nothing; end if;
    -- An admin who writes cards gets the name and the frame, not the coins.
    continue when exists (select 1 from public.admins a where a.user_id = who);
    writers := writers + 1;
    if p_coins > 0 then insert into public.transactions (user_id, kind, amount, note) values (who, 'reward', p_coins, 'Monthly deck, ' || label); end if;
    insert into public.messages (user_id, title, body) values (who, 'You are in the Monthly deck',
      'A card you wrote is in the ' || label || ' deck, with your name on it.' || case when p_coins > 0 then ' ' || p_coins || ' coins are in your wallet.' else '' end
      || case when early then ' You also got the Early contributor frame. Put it on in Shop, Style.' else '' end);
  end loop;
  perform private.audit('card.monthly', null, label || ': ' || total || ' cards, ' || writers || ' writers paid ' || p_coins || ' coins', p_coins * writers, jsonb_build_object('month', m));
  return jsonb_build_object('month', m, 'cards', total, 'writers', writers);
end $$;

-- ─── Who may call what ───────────────────────────────────────────────────────
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.pronamespace::regnamespace::text as ns from pg_proc p where
      (p.pronamespace = 'public'::regnamespace and p.proname in ('admin_monthly', 'admin_publish_monthly'))
   or (p.pronamespace = 'private'::regnamespace and p.proname in ('monthly_credit', 'monthly_credit_trigger'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    if f.ns = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
revoke all on private.monthly_editions, private.monthly_cards from public, anon, authenticated;
