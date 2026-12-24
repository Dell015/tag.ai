/**
 * Plays TagAi from sign up to deleting the account, in a real browser on a phone size screen.
 *   cd e2e && npm install && npx playwright install chromium && npm test
 * It builds the app against a pretend Supabase (server.mjs), so nothing reaches the live project. Set SKIP_BUILD=1 to
 * reuse the last test build, SHOTS=1 to keep a picture of every step in e2e/shots. Run "npm run build" again afterwards
 * before starting the normal app.
 */
import { APP, api, app, button, check, clear, coins, ctx, db, endGame, finish, one, page, playCards, shot, sees, signUp, startGame, stopped, wait } from './app.mjs';

try {
  console.log('\nSign up');
  await signUp('tester@example.com', 'Tester1');
  check('home greets the player', await sees('Kumusta, Tester1.')); await shot('home');
  check('no coins yet', (await coins()) === 0);
  check('age saved', (await one("select is_adult_confirmed from public.profiles where username = 'Tester1'")) === true);
  await page.goto(`${APP}/me/wallet`);
  check('wallet says how to get the first coins', await sees('Finish your first game to get 30 coins.')); await shot('wallet');

  console.log('\nFull game');
  await startGame(['Ana', 'Ben']);
  await page.getByRole('checkbox', { name: /Barkada/ }).click();
  await shot('setup');
  await button(/^Start with/).click();
  await page.waitForURL(/play/);
  await wait(1200); await shot('card');
  await playCards(6);
  await shot('later card');
  await db.query("update auth.users set created_at = now() - interval '20 minutes'");
  await endGame();
  check('recap opens', await sees("That's a wrap.")); await wait(1500); await clear(); await shot('recap');
  check('welcome coins paid after the first game', (await coins()) === 30, String(await coins()));
  check('game counted', (await one("select n from private.counts where what = 'finish'")) === 1);
  check('no intensity shown', !(await page.locator('body').innerText()).match(/intensity/i));

  console.log('\nShop');
  await db.query("insert into public.transactions(user_id, kind, amount, note) select id, 'topup', 100, 'Test' from public.profiles where username = 'Tester1'");
  await page.goto(`${APP}/shop`); await page.getByRole('button', { name: /^Unlock: 50/ }).first().click(); await shot('unlock');
  await page.getByRole('dialog').getByRole('button', { name: /unlock|buy/i }).first().click().catch(async () => button(/^Unlock$|^Unlock deck|^Buy/).click());
  await wait(1500);
  check('deck is owned on the server', (await one("select count(*)::int from public.owned_items where item_id like 'deck-%'")) === 1);
  check('price taken once', (await coins()) === 80, String(await coins()));

  console.log('\nRedeem codes');
  await page.goto(`${APP}/me/redeem`); await page.getByLabel('Code').fill('NOPE99'); await button('Redeem', true).click();
  check('a wrong code says so', await sees('That code does not exist.'));

  console.log('\nInstall on Android');
  const question = page.getByRole('dialog', { name: 'Install TagAi' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' }));
  await page.evaluate(() => localStorage.removeItem('tagai-install')); await page.goto(`${APP}/`); await wait(2500);
  check('no list of steps before one tap can work', !(await question.isVisible()));
  await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.phoneAsked = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });
  await question.waitFor({ timeout: 8000 }).catch(() => undefined); await shot('install android');
  await question.getByRole('button', { name: 'Install TagAi' }).click();
  check("one tap opens the phone's own question", (await page.evaluate(() => window.phoneAsked)) === true); await wait(400);
  check('and it is never asked again', (await page.evaluate(() => localStorage.getItem('tagai-install'))) === 'done');

  console.log('\nNo internet');
  await page.goto(`${APP}/`); await page.evaluate(() => navigator.serviceWorker.ready); 
  for (let i = 0; i < 60 && !(await page.evaluate(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('/stacks/in-game/ZZTAG0')) return true; return false; })); i++) await wait(500);
  await startGame(['Ana', 'Ben']);
  await page.getByRole('checkbox', { name: /Barkada/ }).click(); await button(/^Start with/).click(); await page.waitForURL(/play/); await wait(800);
  await playCards(3); await wait(900);
  const before = await page.locator('body').innerText();
  api.state.down = true; await ctx.setOffline(true); app.kill('SIGSTOP');
  await page.reload(); await wait(2500); await shot('offline game');
  check('a saved game opens again with no internet', !/No connection\n|needs internet/.test(await page.locator('body').innerText()) && await sees(/Card \d+ of/), before.slice(0, 80));
  await playCards(2); check('and goes on', true);
  await page.goto(`${APP}/`); await clear(); await shot('offline home');
  check('home opens, still signed in', await sees('Kumusta, Tester1.')); check('Resume is there', await sees('Resume'));
  await page.goto(`${APP}/shop`); check('the shop explains itself', await sees('This page needs internet. You can still play.')); await shot('offline shop');
  await startGame(['Cy', 'Dee']); await page.getByRole('checkbox', { name: /Barkada/ }).click(); await button(/^Start with/).click(); await page.waitForURL(/play/); await wait(1000);
  await playCards(5); await endGame();
  check('a new game can be started and finished with no internet', await sees("That's a wrap."));
  check('nothing reached the server', (await one("select n from private.counts where what = 'finish'")) === 1);
  app.kill('SIGCONT'); api.state.down = false; await ctx.setOffline(false); await page.goto(`${APP}/`); await wait(3500);
  check('the count arrives later', (await one("select n from private.counts where what = 'finish'")) === 2, String(await one("select n from private.counts where what = 'finish'")));

  console.log('\nDelete account');
  await page.goto(`${APP}/me/settings`); await clear(); await page.getByRole('button', { name: /^Delete account/ }).click(); await wait(500); await shot('delete');
  check('locked until the nickname is typed', await button('Delete my account').isDisabled());
  await page.getByLabel('Type Tester1 to confirm').fill('tester1'); await button('Delete my account').click();
  await page.waitForURL(/welcome/); await wait(1000);
  check('account is gone', (await one('select count(*)::int from auth.users')) === 0);
  check('nothing personal in the action record', (await one("select count(*)::int from public.audit_log a where to_jsonb(a)::text ~* 'tester'")) === 0);
  check('phone is clean', (await page.evaluate(() => JSON.stringify({ ...localStorage }))).match(/Tester1/) === null);
  check('welcome screen is back', await sees('Get started'));
} catch (e) { await stopped(e); }
await finish();
