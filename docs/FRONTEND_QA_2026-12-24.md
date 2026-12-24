# Frontend check, 24 December 2026: what is left

Six problems from this check were fixed first (D105 and D106 in `CLAUDE.md`). This file holds the rest. Numbers 1 and 6 were fixed after that (D107), then 5 and 7 (D108), then 2, 3 and 4 (D109), then 8, 9 and 12 (D110), then 10, 11 and 13 (D111), then 14 to 17 (D112), then 18 to 21 (D114). Everything is ticked. Tick a box when it is done, or write "won't fix" and why.

**Who checked:** a UI/UX reviewer and a simulated user in a hurry (not a real person), on a local copy with no database.

**How sure:** "Seen" means on screen. "Code" means only read in the code. "Double-checked" means it was looked at a second time in the code.

## Medium

- [x] **1. Leaving sign up halfway loses every answer.** Reopening the link starts again at the first screen, with an empty birth date and nickname.
  - Where: `src/app/welcome/page.tsx`. Seen, double-checked.
  - Fix: keep the nickname, colour and step on the phone until sign up is done. Do not store the birth date, because the screen promises we don't keep it. Remembering only that the person passed the age check is enough.
- [x] **2. Keyboard focus gets lost or cannot be seen.** This matters on laptops and for screen readers.
  - Sheets: Tab moves to buttons behind the sheet. `src/components/ui/Sheet.tsx`. Seen.
  - Tool screen: focus stays on the card behind it, and Escape does nothing. `src/components/play/ToolStage.tsx`. Seen.
  - Play card: the focus ring has the same colour as the card. `src/app/globals.css`. Seen.
  - Fix: make the page behind `inert`, move focus into the tool screen, and use `--on-accent` for the ring on cards.
  - Note: `Sheet.tsx` had unsaved edits from other work on this date. Finish those first.
- [x] **3. Tools ignore the app's Reduced motion setting.** The bottle still spun for about 5 seconds. Dice, coin and wheel use the same check, which only reads the phone's own setting.
  - Where: `src/components/play/ToolStage.tsx` (`useReducedMotion`). Wait seen, cause from code.
  - Fix: one shared hook that reads both the phone's setting and the app's.
- [x] **4. Field borders and placeholder text are too faint.** Calculated from the colour values.
  - Borders are 2.17:1 on the page and 1.94:1 on panels. They need 3:1.
  - Placeholders are 2.83:1 to 3.53:1. They need 4.5:1.
  - Empty tick circles in Pick decks are 2.50:1 on Spicy and 2.76:1 on Deep. They need 3:1.
  - Where: `src/app/globals.css`, `src/components/ui/TextField.tsx`, `src/components/auth/AuthParts.tsx`, `src/components/setup/DeckStrip.tsx`.
  - Fix: a lighter border colour for fields only, full `muted` for placeholders, and circles above 60% opacity.
- [x] **5. The end screen repeats itself and could belong to any game.** `src/components/play/Recap.tsx`. Seen.
  - "1 card skipped tonight." repeats the number above it.
  - With one like, the same card shows as both "Card of the night" and "Liked tonight".
  - Ending with 0 cards played still says "No skips tonight. Brave table."
  - Done: the repeats are gone. Still an idea for later: add one line about this table, like who skipped most. Names on the shared picture should be a choice.
- [x] **6. A lock next to "30 free" reads as locked.** Those 30 cards can be played without unlocking, and the price only shows after tapping the lock.
  - Where: `src/components/setup/DeckStrip.tsx` and the setup page. Seen by both reviewers, double-checked.
  - Fix: say "30 free" without the lock, and put the lock beside the rest, like "Unlock all, 50".

## Small

- [x] **7. The install window covers the end screen** about 4 seconds after a game ends. Wait for a tap on Go home or Play again. `src/components/InstallPrompt.tsx`. Seen, double-checked.
- [x] **8. Start timer needs two taps.** The button opens a screen where you tap Start again. `src/components/play/ToolStage.tsx`. Seen.
- [x] **9. Resume always counts down 3 seconds,** even with no timer running. It was built on purpose, but nothing was found that needs it. `src/components/play/PauseSheet.tsx`. Code.
- [x] **10. Birth date step:** Continue is partly below the screen at 360x740. Seen.
- [x] **11. Pick decks never says what Life or Deep means.** Seen.
- [x] **12. Decks tab:** deck names and counts are about 11px. `src/app/(main)/stacks/page.tsx`. Seen.
- [x] **13. Home:** the edges of the card fan are cut off at 360 and 768 wide. Seen.
- [x] **14. Me:** no main heading, and a long name is cut off in its box. `FitName` can fix the name. Seen.
- [x] **15. Leaving the end screen flashes "No game running here"** for a moment. Seen on the developer copy only. `src/app/game/[roomCode]/play/page.tsx`.
- [x] **16. Shared picture:** a long card stops after 4 lines with no "...". `src/lib/share-image.ts`. Code.
- [x] **17. React warning at the end of sign up:** "Cannot update a component while rendering a different component". The page changes address while it is still drawing. `src/app/welcome/page.tsx`. Seen in the console, nothing visibly broke.
- [x] **18. Wild cards glow,** which goes against the "no glows" rule in `CLAUDE.md` section 7. Change the card or the rule. `src/app/globals.css`.

## Left over from the fixes

- [x] **19. PayMongo's return page does not show "Back to game".** Only matters once PayMongo is switched on.
- [x] **20. Long cards on very short screens need scrolling,** because the card's button now always keeps its space.
- [x] **21. A 16-letter name of wide letters with no spaces** still wraps, and is cut in the play header.

## For the owner to decide

- [x] **A shorter game.** Done (D113): 30, 60 or all, and Keep going. There is no way to pick one. Shuffle everything gave 133 cards to 2 players, and the end screen only comes at the end or after End game.
- [x] **Does a skip use up a card?** Decided: no (D113). The app says skipping is free, but it moves the game one card closer to the end.

## Not checked

- Real iPhone and Android phones, swiping by finger, vibration, sound and how smooth the animations are.
- Offline, slow internet, screen readers, 200% zoom, and the phone's own Reduced motion setting.
- Anything that needs the database: accounts, sign in, the Cards feed, payments and Admin.
- Sign up on a tablet or laptop, the under-18 screen, and the finished shared picture.
- Non-drinking mode, large text and left-handed layout during a game.
- The full-game test in `e2e`. It is not installed on this computer.

## Keep

These already work well, so do not lose them while fixing the rest: the jeepney-sign look, the big card text with a clear penalty line, "Still your turn." after a skip, adding players by typing and pressing Enter, and the short, plain wording.

## Suggested order

Nothing is left to fix from this check. See Not checked above for what still needs a real phone or an account.
