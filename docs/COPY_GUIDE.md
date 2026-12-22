# TagAi copy guide

How the words in the app are written (D100). Read this before adding or changing any text a player sees. Card text has its own rules in `docs/CARD_GUIDE.md`.

## Who is reading

Someone at a loud table, one hand on the phone, maybe two drinks in. If they need to read a line twice, the line is too long.

## Limits

| Text | Limit | Example |
|---|---|---|
| Screen and sheet titles | 4 words | Who sits where |
| Helper text under a title or a row | 60 characters | Add players clockwise. Seat 1 starts. |
| Buttons | 3 words | Pick decks |

Payment, the age check, delete warnings, Help and the legal pages may be longer, because a missing detail there costs someone money or a surprise. "Start with N decks" also stays.

`src/lib/copy/__tests__/player-text.test.ts` reads the source and fails when helper text passes 60 characters, a button passes 3 words, or "pot" or "heat" comes back.

## Tone

- Say what happens, then stop. "Left out of every game you start."
- Plain English. Tagalog is for flavor only ("Kumusta", "Ingat!"). Nobody should need it to understand the app or a card.
- Sentence case. No emoji, no em dashes, no all caps.
- Talk to one person: you, your.
- An error says what went wrong and what to do. "This account isn't confirmed yet. Email us for help."
- Never promise something that is not built.

## One word for each thing

| Use | For | Not |
|---|---|---|
| Deck | A set of cards with one mood | pack, stack |
| Unlock | Pay once to own all of a deck | buy a deck |
| Coins | What you pay with | pot, credits |
| Get coins | The button that leads to paying | buy coins, top up |
| Seat | Your place in the turn order | position |
| Player | Anyone at the table | guest, friend |
| Like | Keep a card | save, heart |
| Skip | Free swap, still your turn | pass |
| Refuse | Take what the card says | fail (only when a card can be failed) |
| Non-drinking mode | Every drink becomes a dare | sober mode |
| Wild card | A rare challenge | event |
| Everyone answers | The whole table plays | group card |
| Resume | Go back to a game | continue |
| Go home | Leave to the first screen | back home |
| Intensity | How bold a card is, 1 to 5 | heat |

"Friend" is fine for the invite link, because that person is not at the table yet.

## When to use an info button

Use `<InfoTip k="..." />` when a rule matters but only once, like how free cards work. The screen keeps one short line, and the small "i" holds the rest.

- The words live in `src/lib/copy/info.ts`, as a title and one short paragraph.
- Put it beside a button, never inside one.
- Do not hide a price, a cost, or anything that cannot be undone behind it.
- If the short line already says everything, leave the button out.

## Before you add a line

1. Can the button or title say it instead?
2. Does it use the words in the table above?
3. Is it under the limit?
4. Would it still make sense to someone who does not speak Tagalog?
