/** Starts the test build, the throwaway database and the browser, and holds the steps both tests use. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { makeDatabase } from './database.mjs';
import { startServer } from './server.mjs';

/** later.mjs tests the app with the parts that wait for the owner's setup switched on. */
const LATER = process.argv[1].endsWith('later.mjs');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SHOTS = fileURLToPath(new URL(LATER ? './shots/later/' : './shots/', import.meta.url));
export const APP = 'http://localhost:3199';
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'https://fake.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-key', NEXT_PUBLIC_APP_URL: APP, ...(LATER ? { NEXT_PUBLIC_EMAILS: 'on', NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'test-site-key', NEXT_PUBLIC_PAYMONGO: 'on' } : {}) };
const next = [fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url))];
if (!process.env.SKIP_BUILD) { const b = spawnSync(process.execPath, [...next, 'build'], { cwd: ROOT, env, stdio: ['ignore', 'ignore', 'inherit'] }); if (b.status !== 0) process.exit(1); }
if (process.env.SHOTS) mkdirSync(SHOTS, { recursive: true });

export const db = await makeDatabase();
export const api = await startServer(db, 8499);
export const app = spawn(process.execPath, [...next, 'start', '-p', '3199'], { cwd: ROOT, env, stdio: 'ignore' });
const system = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? system, args: ['--host-resolver-rules=MAP fake.supabase.co:443 127.0.0.1:8499, MAP challenges.cloudflare.com:443 127.0.0.1:8499, MAP checkout.paymongo.com:443 127.0.0.1:8499', '--ignore-certificate-errors', '--no-sandbox', '--no-proxy-server'] });
export const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, ignoreHTTPSErrors: true });
export const page = await ctx.newPage();
page.setDefaultTimeout(15000);
export const crashes = [];
page.on('pageerror', (e) => crashes.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|Failed to fetch/.test(m.text())) crashes.push(m.text().slice(0, 300)); });

let passed = 0; export const failed = []; let n = 0;
export const check = (what, ok, more = '') => { if (ok) passed++; else failed.push(`${what} ${more}`); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${more}`}`); };
export const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${SHOTS}${String(++n).padStart(2, '0')}-${name}.png` }); };
export const button = (name, exact = false) => page.getByRole('button', { name, exact }).first();
export const sees = (text) => page.getByText(text).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
export const one = async (sql, p) => Object.values((await db.query(sql, p)).rows[0] ?? {})[0];
export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const coins = async () => Number(await one("select coins from public.profiles where username = 'Tester1'"));
/** Closes whatever is on top of the screen: the opening animation and the install question. */
export const clear = async () => { for (let i = 0; i < 8; i++) { await wait(400); const skip = page.getByRole('button', { name: /^(skip|not now)$/i }).first(); if (await skip.isVisible().catch(() => false)) await skip.click({ timeout: 2000 }).catch(() => undefined); } };

/** Between turns the whole screen asks to pass the phone. */
export const takePhone = async () => {
  await wait(300);
  const pass = page.getByRole('button', { name: /^Pass the phone to/ });
  if (await pass.isVisible().catch(() => false)) { await pass.click(); await pass.waitFor({ state: 'hidden' }); }
};
export const endGame = async () => { await takePhone(); await button('Pause menu').click(); await wait(500); await shot('pause'); await button('End game').click(); await wait(300); await button('End game').click(); };

/** Takes the phone, turns the card over and taps Next, like a real turn. */
export async function playCards(count) {
  for (let i = 0; i < count; i++) {
    await takePhone();
    await button(/Tap to reveal/).click();
    await wait(900); // the flip, and any tool that opens with the card
    const close = page.getByRole('button', { name: /^(Close|Back to the card|Done)$/ }).first();
    if (await close.isVisible().catch(() => false)) await close.click().catch(() => undefined);
    await button('Next card').click();
    await wait(500);
  }
}

export async function signUp(email, nickname) {
  await page.goto(`${APP}/welcome`);
  await button('Get started').click();
  await page.getByRole('button', { name: /^15 / }).first().click();
  await shot('age');
  await button('Continue').click();
  await page.getByLabel('Email').fill(email);
  await page.getByPlaceholder('New password').fill('password-123');
  await shot('account');
  await button('Create account').click();
  await page.getByLabel('Nickname').fill(nickname);
  await shot('nickname');
  await button('Start playing').click();
  await page.waitForURL(`${APP}/`);
  await clear();
}

export async function startGame(friends) {
  await page.goto(`${APP}/`); await clear();
  await button(/Start a game/).click();
  await page.getByLabel('Player name').waitFor();
  for (const f of friends) { await page.getByLabel('Player name').fill(f); await button('Add').click(); }
  await shot('lobby');
  await button(/^(Pick decks|Next|Continue)/).click();
  await page.waitForURL(/setup/);
}

export const stopped = async (e) => { failed.push(e.message.split('\n')[0]); console.log('STOPPED', e.message.split('\n').slice(0, 4).join(' ')); await shot('stopped'); console.log((await page.locator('body').innerText().catch(() => '')).slice(0, 600), page.url()); };

export const finish = async () => {
  check('no crash in the browser', crashes.length === 0, crashes.slice(0, 5).join(' | '));
  console.log(`\n${passed} passed, ${failed.length} failed`);
  app.kill('SIGCONT'); app.kill(); api.close(); await browser.close();
  process.exit(failed.length ? 1 : 0);
};

for (let i = 0; i < 60; i++) { if (await fetch(APP).then((r) => r.ok, () => false)) break; await wait(500); }
