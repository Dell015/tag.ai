# Full game test

Opens TagAi in a real browser on a phone size screen and plays it like a person: sign up, a full game, the recap, the shop, a wrong code, a game with the internet off, and deleting the account. It takes about two minutes.

It never touches the live project. The database is a throwaway copy made from `supabase/migrations`, so it also proves that a new migration works with the app.

```bash
npm install          # in the main folder, once
cd e2e
npm install          # once
npx playwright install chromium   # once
npm test
```

`npm test` runs two tests. `run.mjs` plays the app as it is live today. `later.mjs` switches on what waits for the owner's setup (codes by email, Forgot password, CAPTCHA, PayMongo) and tests that, plus the Monthly deck and blocking a player. Cloudflare, the emails and PayMongo's page are stand-ins; the payment code is the real one from `supabase/functions/_shared`.

- `SHOTS=1` keeps a picture of every step in `e2e/shots`.
- `SKIP_BUILD=1` reuses the last test build.
- The test builds the app with pretend keys. Run `npm run build` again before `npm start`.
