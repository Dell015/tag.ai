# When things go wrong

One page for the owner. Do the first line of each part right away, then the rest.

## A payment is wrong

| What happened | Do this |
|---|---|
| Says paid, no money came | Admin, Payments, **Decline**, pick "No payment found". They get the reason in the app and can send again. |
| Paid the wrong amount | Decline with "Wrong amount". Send the money back, or give the coins that match it in Admin, Coins. Write the TG code in the note. |
| Paid, but no request | Ask for the screenshot and the date. Find the money first, then Admin, Coins. |
| Coins given twice or by mistake | Do nothing in the app. Message the player. Coins cannot be taken back from a screen; ask Claude if it is a big amount. |
| Wants a refund, decks not used | Your call. Send it by GCash and keep both receipts. Paid online: refund it in PayMongo. |
| Paid online, no coins | `docs/PAYMONGO_SETUP.md`, "When something is off". |
| Someone sends fake receipts | Decline, then block them: Admin, Players, "Fake payments". |

Look before you approve: open your GCash or bank app and find the amount, the time and the TG code. A screenshot alone is not proof.

## A bad post, name or photo

1. Admin, Queue. **Delete** the post, or **Remove photo**. It is gone for everyone at once.
2. Two reports from accounts older than a day hide a post without you.
3. The same person again: Admin, **Players**, or the **Block player** button on the report. Pick why. They are signed out at once, see the reason, and their posts disappear. **Unblock** undoes all of it.
   Someone blocked can still make a new account with another email. Block that one too.
4. Anything sexual with a minor, or a real threat: take a screenshot, remove it, and report it to the PNP Anti-Cybercrime Group. Do not share the screenshot with anyone else.

## The app is down or broken

1. Open it on your phone with Wi-Fi off, then on. If it only fails on Wi-Fi, it is not TagAi.
2. **vercel.com, project tag-ai, Deployments.** A red one on top means the last push failed: the version before it is still live. If the top one is green but the app is broken, open the one before it and choose **Instant Rollback**.
3. **status.supabase.com** and **status.vercel.com.** If one is red, wait. Games on one phone keep working.
4. **supabase.com, project tag.ai.** If it says **Paused**, press Restore. The free plan pauses after a week with no use.
5. Admin, **Errors**: copy the top one and send it to Claude.

Tell people: "TagAi accounts are down. You can still play. Coins are safe."

## Someone got into an account of yours

1. Change the password of that service and sign out everywhere. Order: Google, GitHub, Supabase, Vercel, Resend.
2. Supabase, Project Settings, API Keys: make new keys. Put the new public one in Vercel and redeploy.
3. Admin, Audit log, show Admins: look for coins you did not give.
4. If players' emails may have been seen, the law gives you **72 hours** to tell the National Privacy Commission and the players. Ask a lawyer the same day.

## Someone drank too much

The app says "Drink responsibly" and has a non-drinking mode. If a player writes to you about it, answer the same day. In an emergency the number is **911**.

## Every month

- Supabase, Database, Backups: check there is one (paid plan), or export the tables you cannot lose: profiles, transactions, payment_requests.
- `npm audit` in the project folder. Send Claude anything marked high or critical.
- Admin, Errors and Stats: ten minutes.
- Admin, Monthly deck: pick last month's best posts and publish, if there are at least 10.
