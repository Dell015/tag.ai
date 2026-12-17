# TagAi handoff for ChatGPT

Read this first. It tells you what TagAi is, where everything lives, what state it is in, and how the owner wants answers.

Owner: Randel (GitHub `Dell015`). Repo: https://github.com/Dell015/tag.ai (branch `main`).
Written 7 December 2026 by Claude, which built most of the app with the owner.

## 1. What TagAi is

A party drinking game for Filipino barkadas (ages 18 to 30), built as an installable web app (PWA). Friends sit at one table; one phone runs the game and is passed around, or friends join a room on their own phones by code or QR and watch live. Players draw face-down cards (truths, dares and tool cards with dice, coin, wheel, bottle, timer and vote), tap to reveal, read aloud, then swipe. A heat meter makes cards harder as the night goes on. Cards come in decks (Icebreaker, Family, Life, Deep, Barkada, Lovers, Spicy, Adult, Shuffle everything) and cost coins (1 coin per card, wild cards free). There is also a Topic deck (debates and stories, no drinking), a community Cards feed with Cheers, friends, an inbox, and an admin dashboard.

Tagline: "Take the card or take the shot."

## 2. Where the truth lives

1. **`CLAUDE.md`** (repo root) is the single source of truth: product rules, every decision (D1 to D84 in this folder, see section 4 for later ones), tech stack, conventions. Read it before answering anything. Where it disagrees with older docs, it wins.
2. **`docs/`**: `CARD_GUIDE.md` (how to write cards, with the rules a test enforces), `TOPIC_GUIDE.md`, `SECURITY.md`, `AUTH_SETUP.md`, `DATABASE_SPEC.md`, `ROADMAP.md`, `QA_*.md` (earlier QA passes), `FRONTEND_PLAN.md`.
3. **Legacy, reference only:** `about_tagai.md` (product vision and business intent), `build_plan.md`, `design_plan.md`. Their visual and technical details are out of date.

## 3. Tech and map

Next.js 14.2 (App Router, `src/`), React 18, TypeScript strict, Tailwind 3.4, Framer Motion, Zustand, Supabase (Postgres, Auth, Storage, pg_cron), Vitest. Deploy target Vercel. Commands: `npm run dev`, `npm test`, `npm run lint`, `npm run build`.

- `src/app/` screens: `(main)/` tabs (home, `stacks` = Decks tab, `cards` feed, `shop`, `me` with wallet, settings, admin, friends, inbox, redeem, referral), `game/[roomCode]/` (lobby, `setup`, `play`), `talk/` (Topic deck), `welcome/` (sign up, age gate), `join/`, `r/[code]` (invite links), `help/`, `legal/`.
- `src/lib/game/` pure game logic with tests: `decks.ts` (what each deck contains), `steering.ts` (heat order), `card-queue-builder.ts`, `escalation-engine.ts`, `pot.ts`, `comfort-filters.ts`, `card-kinds.ts`, `wild-cards.ts`.
- `src/lib/data/` card content (`cards.ts`, `tool-cards.ts`, `adult-cards.ts`, `social-cards.ts`, `talk-topics.ts`), `game-pool.ts`, `start-game.ts`, `room-sync.ts`.
- `src/lib/supabase/` every call to the database (`account.ts`, `codes.ts`, `moderation.ts`, `referral.ts`...). The app only talks to the database through security-definer functions (RPCs); tables have row-level security and mostly no direct access.
- `src/stores/` Zustand stores (game, session, profile, wallet, settings, stack, account...).
- `src/components/` by feature (`play`, `admin`, `shop`, `cards`, `auth`, `brand`, `ui`).
- `supabase/migrations/` numbered SQL, the history of the database.

## 4. Important: GitHub is behind the owner's folder

- GitHub's latest commit is 28 October 2026 ("Add Social media deck"). The owner's folder has newer, uncommitted work: the Social media questions moved into the normal decks (no separate Social media deck), a card-quality test, card guide sections 13 to 16, migrations 033 to 035.
- A later QA pass (5 November 2026: page titles, robots and sitemap, rewritten privacy and terms, payment thank-you screen, coin-refund fixes, decisions D85 and D86) was delivered as a zip and is **not in the folder yet**.
- Database: migrations up to **036 are applied** in Supabase (036 fixes two coin exploits; its file is in that zip). **037** (I have paid saved on the server, admin "Says paid" badge, indexes) is written but **not applied**.

So if you read the repo through GitHub, you are seeing the 28 October version. Say so when it matters, and ask the owner for a file when you need the newer one.

## 5. State of the app (December 2026)

Built and working: accounts (email and password, Google), 18+ birth-date gate, decks and pay-per-card pot, offline one-phone games, online rooms with shared pot, seat order, game phone and live view, Topic deck, Cards feed with Cheers and reports, friends and invites (30 coins each), voucher and friend codes, manual GCash and bank QR payments approved by the admin, admin dashboard (review cards, payments, give coins, mail, photos, reports, audit log), brand and opening animation.

Known gaps: no delete-my-account, no password reset (no email domain yet), room updates use polling not Realtime, game cards are built on the phone (so a modified client could cheat the pot), no analytics, legal pages are drafts awaiting a lawyer.

Owner to-dos outside the code: buy a domain and set up Resend email, turn on Confirm email, CAPTCHA and leaked-password protection in Supabase, upgrade Next.js before public launch, register the business (DTI and BIR online) before taking money from strangers.

Open decisions: coin prices (today P10 buys 50 coins, the plan said 1 coin = P1), labels on the tab bar, the purple Deep deck (design rules ban purple), how the owner is notified of payments, and the money model. A business doc suggests replacing the per-card meter with a free daily game plus a Night pass (P29 to P49 for the whole table), and adding bar and brand deals.

Next planned features: Monthly deck (top 100 cheered cards a month, contributors earn coins and an Early contributor frame), Realtime room updates, English / Taglish / Tagalog interface.

## 6. How the owner wants answers

- When he says "ask me questions", list every question you need to fully understand the idea, not just one.
- Priorities: easy to use, hard to make mistakes, easy sign up, secure. Beta testers are friends and family.
- UI must not look AI-made: no emoji, no gradients or glows, no purple, no em dashes, sentence case, flat colours, chunky buttons. Card text in Taglish where natural, Philippine context (pesos, barkada, inuman).
- Never put secrets in answers. `.env.local` holds the Supabase keys and must never be shared or committed.
- Changes to the database are new numbered migrations, never edits to old ones. New cards should start `pending` if the live app cannot place them yet.
- Explain in plain words; he is not a lawyer or accountant, so flag legal and tax points for a professional.

## 7. Good first prompt

"Read CHATGPT_HANDOFF.md and CLAUDE.md in Dell015/tag.ai. Then answer: <question>. Tell me which files you read, and say if what I ask depends on the newer work listed in section 4."
