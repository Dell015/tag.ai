/**
 * Tests the parts that wait for the owner's setup, with their switches on: the sign in check, codes by email, Forgot
 * password and PayMongo. Also blocking a player and the Monthly deck, because those need an admin.
 *   node later.mjs     (SKIP_BUILD=1 and SHOTS=1 work here too)
 * Cloudflare, the email and the PayMongo page are stand-ins in server.mjs. The code of the two payment functions is the real one.
 */
import { APP, api, button, check, clear, coins, ctx, db, finish, one, page, playCards, shot, sees, startGame, stopped, wait } from './app.mjs';

const EMAIL = 'tester@example.com';
const code = async (email = EMAIL) => { for (let i = 0; i < 40 && !api.state.codes[email]; i++) await wait(150); return api.state.codes[email]; };
const signOut = async () => { await page.evaluate(() => { for (const k of Object.keys(localStorage)) localStorage.removeItem(k); }); await ctx.clearCookies(); await page.goto(`${APP}/welcome`); };
const signIn = async (email, password) => { await page.goto(`${APP}/welcome`); await button('Sign in', true).click(); await page.getByLabel('Email').fill(email); await page.getByPlaceholder('Your password').fill(password); await button('Sign in', true).click(); };

try {
  api.state.captcha = true; api.state.confirm = true;

  console.log('\nNew account, confirmed with a code');
  await page.goto(`${APP}/welcome`); await button('Get started').click();
  await page.getByRole('button', { name: /^15 / }).first().click(); await button('Continue').click();
  await page.getByLabel('Email').fill(EMAIL); await page.getByPlaceholder('New password').fill('password-123'); await button('Create account').click();
  check('asks for the code', await sees('Enter your code')); await shot('code');
  check('a new code has to wait', await button(/^New code in/).isDisabled());
  await page.getByLabel('Code').fill('000000'); await button('Continue').click();
  check('a wrong code says so', await sees('That code did not work.'));
  await page.getByLabel('Code').fill(await code()); await button('Continue').click();
  await page.getByLabel('Nickname').fill('Tester1'); await button('Start playing').click(); await page.waitForURL(`${APP}/`); await clear();
  check('signed in', await sees('Kumusta, Tester1.')); check('age saved', (await one("select is_adult_confirmed from public.profiles where username = 'Tester1'")) === true);

  console.log('\nThe same email again');
  await signOut(); await button('Get started').click(); await page.getByRole('button', { name: /^15 / }).first().click(); await button('Continue').click();
  await page.getByLabel('Email').fill(EMAIL); await page.getByPlaceholder('New password').fill('password-999'); await button('Create account').click();
  check('says it has an account', await sees('That email already has an account.'));

  console.log('\nForgot password');
  await signIn(EMAIL, 'wrong-password'); check('wrong password', await sees('Wrong email or password.')); await shot('sign in');
  await button('Forgot password?').click(); await shot('forgot'); await button('Send code').click();
  check('code screen', await sees(/Sent to tester@example.com/)); await page.getByLabel('Code').fill(await code()); await button('Continue').click();
  check('new password screen', await sees('Pick a new password'));
  // A phone that comes back from the mail app announces the sign in again. The screen has to stay.
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')); }); await wait(1200);
  check('stays until it is saved', await sees('Pick a new password')); await shot('new password');
  await page.getByLabel('New password', { exact: true }).fill('new-password-1'); await button('Save password').click();
  await page.waitForURL(`${APP}/`); await clear(); check('signed in with it', await sees('Kumusta, Tester1.'));
  await signOut(); await signIn(EMAIL, 'new-password-1'); await page.waitForURL(`${APP}/`); await clear(); check('and it works the next time', await sees('Kumusta, Tester1.'));

  console.log('\nAn account that was never confirmed');
  await db.query("insert into auth.users(email, password, email_confirmed_at) values ('late@example.com', 'password-123', null)");
  await signOut(); await signIn('late@example.com', 'password-123');
  check('gets a new code', await sees('Enter your code')); await page.getByLabel('Code').fill(await code('late@example.com')); await button('Continue').click();
  await page.getByLabel('Nickname').fill('LateOne'); await button('Start playing').click(); await wait(2500);
  check('and is asked for a birthday', await sees('When were you born?'));
  check('and gets in', (await one("select count(*)::int from public.profiles where username = 'LateOne'")) === 1);
  await db.query('update public.profiles set is_adult_confirmed = true');

  console.log('\nPay online');
  await signOut(); await signIn(EMAIL, 'new-password-1'); await page.waitForURL(`${APP}/`); await clear();
  await page.goto(`${APP}/shop?tab=coins`); await button('₱10').click(); await wait(500); await shot('pay sheet');
  await button('Pay online').click(); await page.waitForURL(/checkout\.paymongo\.com/); check('PayMongo page has the price', await sees('Pay 10'));
  await page.goto(`${APP}/shop?tab=coins`); check('an unpaid page can be opened again', await sees('Waiting for payment')); await shot('waiting');
  await button('Pay', true).click(); await page.waitForURL(/checkout\.paymongo\.com/); await page.getByText('Pay now').click(); await page.waitForURL(/paid=TG-/);
  check('checking', await sees('Checking your payment')); await shot('checking');
  check('coins shown', await sees('Coins added')); await wait(1200); await shot('paid');
  check('50 coins, once', (await coins()) === 50 && api.state.calls.filter((x) => x === 'webhook paid').length === 1 && api.state.calls.includes('webhook already'), JSON.stringify([await coins(), api.state.calls.filter((x) => /webhook/.test(x))]));
  await button('Done').click(); await wait(800); check('address is clean', !/paid=/.test(page.url())); check('nothing waiting', !(await page.locator('body').innerText()).includes('Waiting for payment'));
  await page.goto(`${APP}/shop?tab=coins`); await button('₱20').click(); await button('Pay by QR').click(); check('QR still works', await sees('Put this code in the payment message')); await button('Cancel request').click();

  console.log('\nMonthly deck');
  await db.query("insert into public.admins select id from public.profiles where username = 'LateOne'");
  const posts = ['What do you text first after a fight?', 'Which friend gives the best love advice?', 'When did you last write a letter by hand?', 'Who taught you how to say sorry?', 'What gift will you never throw away?', 'Sing one line from your heartbreak song.', 'How long do you wait before you reply?', 'Where would you hide from an awkward date?', 'Why do people stay when they are not happy?', 'Name a movie couple you believe in.', 'What is your worst excuse to cancel plans?', 'Do you still have old photos together?'];
  await db.query("insert into public.posts(author_id, kind, deck_id, body, created_at) select p.id, 'truth', 'lovers', x, date_trunc('month', now()) - interval '9 days' from public.profiles p, unnest($1::text[]) x where p.username = 'Tester1'", [posts]);
  await page.goto(`${APP}/stacks`); await sees('TagAi decks'); check('no Monthly deck yet', (await page.getByRole('link', { name: /^Monthly/ }).count()) === 0);
  await signOut(); await signIn('late@example.com', 'password-123'); await page.waitForURL(`${APP}/`); await clear();
  await page.goto(`${APP}/me/admin`); await page.getByLabel('Section').selectOption('monthly'); await sees('What do you text first'); await shot('monthly pick');
  for (let i = 0; i < 11; i++) await page.getByRole('button', { name: 'Pick', exact: true }).first().click();
  await button('Edit').click(); await page.getByLabel('Card text').fill('What did love teach you the hard way?'); await page.getByRole('dialog').getByText('Exes').click(); await wait(400); await shot('monthly edit'); await button('Done', true).click(); await wait(500);
  await button('Publish 11 cards').click(); await wait(500); await shot('monthly ask'); await button('Publish deck').click();
  check('deck is live', await sees(/is live with 11 cards/)); await wait(1000); await shot('monthly live');
  check('writer paid, once', (await coins()) === 100, String(await coins()));
  await signOut(); await signIn(EMAIL, 'new-password-1'); await page.waitForURL(`${APP}/`); await clear();
  await page.goto(`${APP}/stacks`); await page.getByRole('link', { name: /^Monthly/ }).click(); await page.waitForURL(/monthly/);
  check('cards say who wrote them', await sees('By Tester1.')); await shot('monthly deck');
  await page.goto(`${APP}/cards`); check('the feed points to it', await sees('Top cards can join the'));
  await page.goto(`${APP}/shop?tab=style`); check('early frame is mine', await sees('Early contributor')); await shot('early frame');
  await startGame(['Ana', 'Ben']); await page.getByRole('checkbox', { name: /Monthly/ }).click(); await shot('monthly setup'); await button(/^Start with 1 deck/).click(); await page.waitForURL(/play/); await wait(1000);
  await shot('monthly back'); const tap = button(/Tap to reveal/); if (await tap.isVisible().catch(() => false)) { await tap.click(); await wait(900); }
  check('the card has the name', await sees('Monthly, by Tester1')); await shot('monthly card'); await button('Next card').click(); await wait(500); await playCards(2);

  console.log('\nBlock a player');
  await signOut(); await signIn('late@example.com', 'password-123'); await page.waitForURL(`${APP}/`); await clear();
  await page.goto(`${APP}/me/admin`); await page.getByLabel('Section').selectOption('players'); await page.getByLabel('Find a player').fill('tester1'); await button('Search').click(); await wait(800); await shot('players');
  const admin = JSON.stringify(await ctx.storageState());
  // The player is signed in on another phone at that moment.
  const other = await page.context().browser().newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true }); const p2 = await other.newPage();
  await p2.goto(`${APP}/welcome`); await p2.getByRole('button', { name: 'Sign in', exact: true }).first().click(); await p2.getByLabel('Email').fill(EMAIL); await p2.getByPlaceholder('Your password').fill('new-password-1'); await p2.getByRole('button', { name: 'Sign in', exact: true }).first().click(); await p2.waitForURL(`${APP}/`); await wait(1500);
  await button('Block player').click(); await page.getByRole('dialog').getByText('Spam', { exact: true }).click(); await wait(300); await shot('block'); await page.getByRole('dialog').getByRole('button', { name: 'Block player' }).click();
  check('blocked in Admin', await sees('Tester1 is blocked')); await wait(700); await shot('blocked player'); check('admin still signed in', admin.length > 10);
  await p2.goto(`${APP}/`); check('the player sees why', await p2.getByText('Your account is blocked').waitFor({ timeout: 10000 }).then(() => true, () => false)); check('with the reason', await p2.getByText('Spam', { exact: true }).isVisible());
  await p2.screenshot({ path: process.env.SHOTS ? new URL('./shots/later/99-blocked.png', import.meta.url).pathname : '/dev/null', type: 'png' }).catch(() => undefined);
  await p2.getByRole('button', { name: 'OK' }).click(); await p2.goto(`${APP}/welcome`); await p2.getByRole('button', { name: 'Sign in', exact: true }).first().click(); await p2.getByLabel('Email').fill(EMAIL); await p2.getByPlaceholder('Your password').fill('new-password-1'); await p2.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  check('and cannot sign in again', await p2.getByText(/This account is blocked/).waitFor({ timeout: 10000 }).then(() => true, () => false));
  await other.close();
  check('name is off the cards', (await one("select count(*)::int from public.cards where extra ->> 'by' = 'Tester1'")) === 0);
  await button('Unblock').click(); await wait(300); await page.getByRole('dialog').getByRole('button', { name: 'Unblock' }).click(); check('unblocked', await sees(/can sign in again/));
  check('every sign in used a fresh check', !api.state.calls.includes('captcha reused'));
} catch (e) { await stopped(e); }

await finish();
