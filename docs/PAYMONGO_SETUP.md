# Automatic payments with PayMongo

The code is ready and switched off. When these steps are done, a player taps **Pay online**, pays on PayMongo's page, and the coins arrive by themselves. The QR way stays as the second button.

You need a PayMongo account that is approved for live payments (they ask for your DTI and BIR papers, a government ID and a bank account).

## Keys: where each one goes

| Name | Where you put it | Never |
|---|---|---|
| Secret key (`sk_test_` or `sk_live_`) | Supabase, Edge Functions, Secrets: `PAYMONGO_SECRET_KEY` | in the code, in Vercel, in chat |
| Webhook secret (`whsk_`) | Supabase, Edge Functions, Secrets: `PAYMONGO_WEBHOOK_SECRET` | in the code, in Vercel, in chat |
| App address, for example `https://tag-ai-omega.vercel.app` | Supabase, Edge Functions, Secrets: `APP_URL` | |
| The switch, `test` or `on` | Vercel, Environment Variables: `NEXT_PUBLIC_PAYMONGO` | |

You type the two secrets yourself. Claude does not need to see them.

## Step 1: get it ready

1. Migration `051_paymongo.sql` has run (ask Claude).
2. The functions `create-checkout` and `paymongo-webhook` are deployed with **Verify JWT off** (ask Claude, or `supabase functions deploy create-checkout --no-verify-jwt` and the same for the other).
3. PayMongo dashboard, Settings, Payment methods: switch on GCash, Maya and QR Ph. If one is missing, add the secret `PAYMONGO_METHODS` with the ones you have, for example `gcash,qrph`. The names are `gcash`, `paymaya`, `qrph`, `grab_pay` and `card`.

## Step 2: try it with test money

1. Put the **test** secret key in `PAYMONGO_SECRET_KEY`.
2. PayMongo dashboard in **test mode**, Webhooks: add `https://mqdwmrokvtvtexaecqdv.supabase.co/functions/v1/paymongo-webhook` with the event `checkout_session.payment.paid`. Copy its secret into `PAYMONGO_WEBHOOK_SECRET`.
3. Vercel: `NEXT_PUBLIC_PAYMONGO` = `test`, then redeploy. **Only admins see the button.** The server refuses everyone else too, so nobody can get free coins from a test key.
4. Buy a pack on your phone, once in the browser and once from the Home Screen app. The coins should arrive within seconds and Admin, Payments should say `paid online`.
5. Take those test coins into account: they are real coins in your own wallet.

## Step 3: real money

1. Replace the secret key with the **live** one.
2. PayMongo dashboard in **live mode**: add the same webhook again. It has a **different secret**. Put that one in `PAYMONGO_WEBHOOK_SECRET`.
3. Vercel: `NEXT_PUBLIC_PAYMONGO` = `on`, then redeploy.
4. Buy the ₱10 pack yourself. If PayMongo refuses such a small amount, tell Claude: the smallest pack has to go up.

## When something is off

| What you see | What it means |
|---|---|
| "Online payment did not start" | PayMongo refused. Supabase, Edge Functions, `create-checkout`, Logs says why. Most often a payment method that is not switched on. |
| Paid in PayMongo, no coins | Supabase, Edge Functions, `paymongo-webhook`, Logs. `401` means the webhook secret is wrong. No call at all means the webhook address is wrong. Then Admin, Payments, "Started online, not paid", **Add coins**. |
| "Payment needs a look" in the Audit log | Money came in that does not match a request, or less than the price. Look it up in PayMongo by the id in the row. No coins were added. |
| Refund | Do it in PayMongo. Coins are not taken back by themselves. |

## Turning it off

Vercel: remove `NEXT_PUBLIC_PAYMONGO` and redeploy. Payments that are already open still get their coins.

## How it stays safe

- The price comes from the database, never from the phone.
- Coins are added only after PayMongo's signed message, once per payment, and only for the full price.
- Card and wallet details are typed on PayMongo's page. TagAi never sees them.
