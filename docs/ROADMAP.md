# Roadmap: what is left before release

Updated 2026-12-24. The first roadmap is in git history. Done items are not listed.

## Beta with people you know: ready now

1. **Play one full game on the live site**, then one in airplane mode. No game was counted yet after the update of 24 December (Admin, Stats).
2. **Google sign in must be public.** Google Cloud, Google Auth Platform, Audience: the publishing status must say "In production". While it says "Testing", only people on its test list can sign in with Google.
3. **Supabase, Authentication, URL Configuration:** the Site URL is the plain address, without `/**` (`docs/AUTH_SETUP.md`).
4. **Coins for testers come from a code:** Admin, Codes. Do not take money from them yet.
5. Ask people you know, all 18 or older. Email is not confirmed yet, so do not post the link in public.

## Before the public launch

These need an account, money or a decision from the owner.

1. **Own domain** (about PHP 600 a year). Then in Vercel: add the domain and set `NEXT_PUBLIC_APP_URL`. In Supabase: change the Site URL and the redirect list. In Google Cloud: add it to the sign in client. In `src/lib/contact.ts`: swap the personal Gmail for an address on the domain; players see it in Help, Privacy, Terms and payments.
2. **Resend domain.** Emails can then reach every player, not only the owner. Then follow `docs/AUTH_SETUP.md`: Forgot password and Confirm email are built and wait for a switch.
3. **CAPTCHA** (Cloudflare Turnstile, free). Built, waits for a key: `docs/AUTH_SETUP.md`.
4. **Supabase Pro** (about USD 25 a month): daily backups, no pause after a week of silence, leaked password protection. **Vercel Pro** once money comes in, since the free plan is for non-commercial use.
5. **DTI and BIR registration** before selling coins to strangers. Ask an accountant about receipts.
6. **A lawyer** reads Terms and Privacy. "Who we are" on the Privacy page still has to name you or the registered business. Then the "Draft" badge comes off (`src/components/legal/LegalPage.tsx`).
7. **Two step sign in** on GitHub, Vercel, Supabase, Google, Resend and the GCash and bank accounts.
8. **Three real phones**, one full game each: an iPhone, a mid-range Android, a cheap Android. Include one game with the internet off.
9. **Review the cards** nobody has looked at yet: Admin, Review cards.

## After people play it

Look at Admin, Stats before choosing. In rough order of value for the work:

- The first Monthly deck: Admin, Monthly deck, once there are 10 good posts.
- PayMongo, so coins arrive without the owner approving each payment. Built, waits for an account: `docs/PAYMONGO_SETUP.md`.
- English, Taglish or Tagalog interface.
- Online rooms again: built, hidden, and closed on the server. `047_launch_server.sql` says how to open them.
- Bar and brand sessions.

## How you receive payments

**Recommended: PayMongo.** A Philippine payment gateway that gives you GCash, Maya, QR Ph and cards through one integration, with a hosted checkout page (you never touch card numbers).

Fees as listed on PayMongo's site (percentages exclude VAT; check the live rate card before you commit, the card fee was listed two different ways):

| Method | Fee |
|---|---|
| QR Ph | 1.3% |
| Maya | 1.79% |
| GCash | 2.23% |
| Cards | about 3.1% to 3.5% plus a fixed ₱13 to ₱15 |

What that means for your packs (₱10, ₱20, ₱50, ₱100): on GCash the fee is about ₱0.22 on ₱10, which is fine. On a card, the fixed fee alone is more than a ₱10 pack costs and a quarter of a ₱50 pack. PayMongo may not accept payments as small as ₱10 on every method: the first live test will tell. **Offer GCash, Maya and QR Ph only at first, no cards.** It is also less work (no card security rules).

What you need: DTI business name registration, BIR certificate (Form 2303), a government ID, and a bank or wallet to receive payouts. You do not need a company (SEC); a sole proprietorship is enough to start.

Alternatives if PayMongo says no: Xendit and Maya Business (similar), HitPay. They need the same kind of documents.

**Not recommended:** asking people to send GCash to your personal number and adding coins by hand. It works for a test with two friends, but it is slow, easy to abuse, mixes personal and business money, and may break the wallet's rules for business use.

**Native app stores:** because this is a web app (PWA), payments go straight to you and no store takes a cut. If you later wrap it as an iPhone or Android app, Apple and Google require their own in-app purchase for digital goods like coins, with a 15% to 30% cut. That is another reason to stay a web app for now.

## Legal checks (ask a lawyer, I am not one)

- **Coins as money:** coins you sell should be non-refundable by default, not withdrawable, not transferable between players, and only spendable in the app. That keeps them closer to app credits than to e-money, which the Bangko Sentral regulates. Confirm this with a lawyer before you sell coins publicly.
- **Alcohol:** 18+ gate, drink responsibly line, and the option to play without drinking are already in the app. Keep them. Avoid wording that pushes people to drink more.
- **Suggested cards:** review before publishing, no real names, no slurs (see the suggestions notes in `CLAUDE.md` D36).
- **Privacy:** the Data Privacy Act applies as soon as you store emails and names. Tell people what you keep, why, and how to delete it.
- **Taxes:** ask an accountant about VAT or percentage tax and receipts.

