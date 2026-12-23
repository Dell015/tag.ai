/* TagAi service worker: makes the app open and play with no internet.
   - Pages: always from the internet first, so a new version is never held back. The saved copy is only used when
     there is no connection, or when the connection takes longer than WAIT.
   - Program files (/_next/static): never change once made, so the saved copy is used right away.
   - Everything else (accounts, coins, photos, payments) is left alone and never saved here.
   Each release registers this file with its own ?v=, which makes one new cache and removes the old ones. */
const V = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `tagai-app-${V}`;
const WAIT = 5000;
const OFFLINE = '/offline.html';
/* Pages with a code in the address are saved once with this stand-in code, which is swapped when they are used. */
const CODE = 'ZZTAG0';
const PAGES = [
  '/', '/welcome', '/cards', '/stacks', '/stacks/liked', '/shop', '/help', '/legal/terms', '/legal/privacy',
  '/me', '/me/wallet', '/me/settings', '/me/settings/trashed', '/me/redeem', '/me/referral', '/me/suggest', '/me/inbox', '/me/leaderboard',
  `/game/${CODE}`, `/game/${CODE}/setup`, `/game/${CODE}/play`, `/stacks/${CODE}`, `/stacks/in-game/${CODE}`,
];
const FILES = [OFFLINE, '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/apple-touch-icon.png'];

const savedPath = (path) => {
  const p = path.length > 1 ? path.replace(/\/$/, '') : path;
  if (PAGES.includes(p) && !p.includes(CODE)) return { page: p };
  const m = /^(\/game\/|\/stacks\/in-game\/|\/stacks\/)([\w-]{1,64})(\/setup|\/play)?$/.exec(p);
  if (!m || (m[3] && m[1] !== '/game/')) return null;
  return { page: `${m[1]}${CODE}${m[3] || ''}`, code: m[2] };
};

/** Saves one file unless it is there already. Throws when it cannot be fetched. */
async function keep(cache, url) {
  if (await cache.match(url)) return;
  // Program files keep their name while they stay the same, so an update only downloads what changed.
  const had = url.startsWith('/_next/static/') ? await caches.match(url) : undefined;
  const res = had || await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await cache.put(url, res.clone());
  if (!url.split('?')[0].endsWith('.css')) return;
  const css = await res.text();
  const fonts = [...css.matchAll(/url\((["']?)([^)"']+\.woff2)\1\)/g)].map((m) => new URL(m[2], new URL(url, self.location.origin)).pathname);
  await Promise.all([...new Set(fonts)].map((f) => keep(cache, f)));
}

/** A page is only saved once every program file it needs is saved, so a half-loaded page can never open. */
async function keepPage(cache, path) {
  const res = await fetch(path, { credentials: 'same-origin', headers: { Accept: 'text/html' } });
  if (!res.ok || res.redirected) return;
  const html = await res.text();
  const files = [...new Set([...html.matchAll(/\/?_next\/static\/[^"'\\\s<>)]+\.(?:js|css|woff2)(?:\?[^"'\\\s<>)]*)?/g)].map((m) => (m[0][0] === '/' ? m[0] : `/${m[0]}`)))];
  for (const f of files) await keep(cache, f);
  await cache.put(path, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...(res.headers.get('content-security-policy') ? { 'Content-Security-Policy': res.headers.get('content-security-policy') } : {}) } }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map((f) => keep(cache, f)));
    // One at a time, so the first visit stays quick on a slow phone.
    for (const p of PAGES) await keepPage(cache, p).catch(() => undefined);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const mine = (await caches.keys()).filter((k) => k.startsWith('tagai-') && k !== CACHE);
    // The release before this one stays, because a tab that is still open may ask for its files.
    const old = mine.filter((k) => k.startsWith('tagai-app-')).slice(0, -1);
    await Promise.all([...mine.filter((k) => !k.startsWith('tagai-app-')), ...old].map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function savedPage(url) {
  const cache = await caches.open(CACHE);
  const hit = savedPath(url.pathname);
  const res = hit && await cache.match(hit.page);
  if (!res) return null;
  if (!hit.code) return res;
  return new Response((await res.text()).replaceAll(CODE, hit.code), { headers: res.headers });
}

async function openPage(request) {
  const url = new URL(request.url);
  const live = fetch(request);
  live.catch(() => undefined);
  try {
    const slow = new Promise((ok) => { setTimeout(() => ok(null), WAIT); });
    const first = await Promise.race([live, slow]);
    if (first) return first;
    return (await savedPage(url)) || await live;
  } catch {
    return (await savedPage(url)) || (await caches.match(OFFLINE)) || Response.error();
  }
}

async function programFile(request) {
  const hit = await caches.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request.url, copy)).catch(() => undefined); }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') { event.respondWith(openPage(request)); return; }
  if (url.pathname.startsWith('/_next/static/')) { event.respondWith(programFile(request)); return; }
  if (FILES.includes(url.pathname)) event.respondWith(fetch(request).catch(async () => (await caches.match(url.pathname)) || Response.error()));
});
