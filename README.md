# TagAi

A pass-the-phone drinking game for Filipino barkadas. Next.js 16 web app that installs on the Home Screen and plays without internet.

**Read `CLAUDE.md` first.** It has the status, every decision and how the code is laid out.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # rules and data
npm run lint
npm run build
```

Without Supabase keys in `.env.local` the app runs on its own, with a profile kept in the browser.

To play the whole app automatically in a browser, see `e2e/README.md`.
