# Sign in setup (Supabase dashboard)

Project `mqdwmrokvtvtexaecqdv`. How players sign in today: **email and password**, or **Google**. The email code screen exists but is off.

## How it is set now
- Authentication, Providers, Email: on, **Confirm email off** (no email can reach players yet).
- Authentication, Providers, Google: on. The app asks Supabase whether to show the button.
- Authentication, URL Configuration: **Site URL** is `https://tag-ai-omega.vercel.app`, plain, with nothing after it. **Redirect URLs** has `https://tag-ai-omega.vercel.app/**` and, for testing, `http://localhost:3000`. The `/**` belongs only in the second list.

## When the domain and Resend are ready

The screens for this are built and switched off. In this order:

1. Authentication, Emails, SMTP Settings: connect Resend with the verified domain. Raise the hourly email limit under Rate Limits.
2. Email Templates. TagAi asks for a **code**, not a link, because a link opens in the browser and the Home Screen app does not share its sign in with it. Put `{{ .Token }}` in the body of all three:
   - **Confirm signup**: `Your TagAi code is {{ .Token }}`
   - **Reset password**: `Your code for a new TagAi password is {{ .Token }}`
   - **Magic Link**: `Your TagAi sign in code is {{ .Token }}`
3. Vercel: `NEXT_PUBLIC_EMAILS` = `on`, then redeploy. This shows **Forgot password?** on Sign in.
4. Test Forgot password with your own account.
5. Only then turn **Confirm email** on (Authentication, Providers, Email). New players type a code before they pick a nickname. Turning it on before step 3 would lock new players out.
6. Optional: `NEXT_PUBLIC_CODE_SIGNIN` = `on` shows "Email me a code instead".

## CAPTCHA (Cloudflare Turnstile, free)

Stops programs from making accounts and guessing passwords. Most players never see it. **The order matters: if Supabase asks for it before the app sends it, nobody can sign in.**

1. dash.cloudflare.com, Turnstile, Add widget. Hostnames: your domain and `tag-ai-omega.vercel.app`. Mode: Managed.
2. Vercel: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = the **site key** (it is public). Redeploy, then check that you can still sign in.
3. Wait a day, so phones that have TagAi open get the new version.
4. Supabase, Authentication, Bot and Abuse Protection: turn on CAPTCHA, pick Turnstile, paste the **secret key** there. It goes nowhere else.
5. Sign out and sign in on your phone. If it fails, turn step 4 off again and tell Claude.

"We could not check your browser" means the site key is missing in Vercel, the two keys are not from the same widget, or the address is not in the hostname list.

## What happens at sign up
1. Birth date on the phone (never sent), then the account, then a nickname and colour.
2. The database makes the profile (trigger `handle_new_user`). **No coins yet.**
3. After the first finished game (5 cards or more, account at least 10 minutes old) `claim_rewards` adds 30 coins, and the invite reward if someone invited them.

Never put the `service_role` key in `.env.local`, in Vercel public variables or in any `NEXT_PUBLIC_` name.
