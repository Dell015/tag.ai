# TagAi handoff for ChatGPT

Read this first, then `CLAUDE.md`, which is the single source of truth (what the app is, its state, every decision, the tech, the conventions).

Owner: Randel (GitHub `Dell015`). Repo: https://github.com/Dell015/tag.ai (branch `main`). Updated 23 December 2026 by Claude.

- `docs/CARD_GUIDE.md`: how to write cards. A test enforces most of it.
- `docs/COPY_GUIDE.md`: how the interface talks, with length limits and one word per thing.
- `docs/SECURITY.md`, `docs/ROADMAP.md`, `docs/AUTH_SETUP.md`, `docs/WHEN_THINGS_GO_WRONG.md`.
- `docs/old/`: history. Do not use it as a description of the app today.

## How the owner wants answers

- When he says "ask me questions", list every question you need to fully understand the idea, not just one.
- Priorities: easy to use, hard to make mistakes, easy sign up, secure. Beta testers are friends and family.
- UI must not look AI-made: no emoji, no gradients or glows, no purple, no em dashes, sentence case, flat colours, chunky buttons. Card text in Taglish where natural, Philippine context (pesos, barkada, inuman).
- Never put secrets in answers. `.env.local` holds the Supabase keys and must never be shared or committed.
- Changes to the database are new numbered migrations, never edits to old ones. New cards should start `pending` if the live app cannot place them yet.
- Explain in plain words; he is not a lawyer or accountant, so flag legal and tax points for a professional.

## Good first prompt

"Read CHATGPT_HANDOFF.md and CLAUDE.md in Dell015/tag.ai. Then answer: <question>. Tell me which files you read."
