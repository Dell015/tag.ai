/** Answers the few Supabase web addresses TagAi uses, from the throwaway database, with the same roles and row rules. */
import { createServer } from 'node:https';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac, randomUUID } from 'node:crypto';
import { checkout, webhook } from '../supabase/functions/_shared/paymongo.ts';

const ID = /^[a-z_][a-z0-9_]*$/i;
const name = (x) => { if (!ID.test(x)) throw new Error(`Bad name ${x}`); return `"${x}"`; };

export function startServer(db, port) {
  const dir = mkdtempSync(join(tmpdir(), 'tagai-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=fake.supabase.co', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem')], { stdio: 'ignore' });
  const tokens = new Map();
  /** captcha and confirm copy the Supabase switches. codes holds the last code sent to each email. */
  const state = { down: false, calls: [], captcha: false, confirm: false, codes: {}, pages: {} };
  const passes = new Set();
  const PAY = { PAYMONGO_SECRET_KEY: 'sk_live_test', PAYMONGO_WEBHOOK_SECRET: 'whsk_test', APP_URL: 'http://localhost:3199' };
  const mail = (email) => { state.codes[email] = String(100000 + Math.floor(Math.random() * 900000)); };
  /** Passes on a request to the real function code, with the throwaway database behind it. */
  const run = async (req, raw, handler, parts, res, head) => {
    const r = await handler(new Request('https://fake.supabase.co', { method: req.method, headers: Object.entries(req.headers).filter(([k]) => !k.startsWith(':')).map(([k, v]) => [k, String(v)]), body: raw.length ? raw : undefined }), { env: (n) => PAY[n], ...parts });
    res.writeHead(r.status, { ...head, ...Object.fromEntries(r.headers) }); res.end(await r.text());
  };
  let queue = Promise.resolve();
  /** One request at a time, as the player who sent it: that is how the row rules get tested. */
  const as = (uid, work) => {
    const run = queue.then(async () => {
      await db.exec(`begin; select set_config('request.uid', '${uid ?? ''}', true); set local role ${uid ? 'authenticated' : 'anon'}`);
      try { const r = await work(); await db.exec('commit'); return r; } catch (e) { await db.exec('rollback'); throw e; }
    });
    queue = run.catch(() => undefined);
    return run;
  };
  const session = (u) => {
    const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const access = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: u.id, email: u.email, exp, role: 'authenticated' })}.${Buffer.from(randomUUID()).toString('base64url')}`;
    tokens.set(access, u.id);
    return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: u.id, user: { id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: {}, user_metadata: {}, identities: [{ id: u.id }], created_at: new Date().toISOString() } };
  };

  const paid = async (s, pay, c) => db.query('select public.paymongo_paid($1, $2, $3) as answer', [s, pay, c]).then((r) => ({ answer: r.rows[0].answer }), (e) => ({ error: e.message }));

  const server = createServer({ key: readFileSync(join(dir, 'k.pem')), cert: readFileSync(join(dir, 'c.pem')) }, (req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*', 'content-type': 'application/json' };
      const send = (code, body) => { res.writeHead(code, head); res.end(body === undefined ? '' : JSON.stringify(body)); };
      if (state.down) { req.socket.destroy(); return; }
      if (req.method === 'OPTIONS') { send(204); return; }
      // Stand-ins for Cloudflare and for the PayMongo page.
      if (req.headers.host === 'challenges.cloudflare.com') {
        res.writeHead(200, { 'content-type': 'text/javascript' });
        res.end(`(() => { const all = {}; let n = 0; const make = (id) => setTimeout(() => all[id] && all[id].callback('pass-' + Math.random().toString(36).slice(2)), 150); window.turnstile = { render: (b, o) => { const id = 'w' + (++n); all[id] = o; make(id); return id; }, reset: make, remove: (id) => { delete all[id]; } }; })()`);
        return;
      }
      if (req.headers.host === 'checkout.paymongo.com') {
        const page = state.pages[req.url.split('/')[1].split('?')[0]];
        if (!page) { res.writeHead(404); res.end(); return; }
        if (req.url.endsWith('?pay')) {
          const body = JSON.stringify({ data: { id: 'evt_1', type: 'event', attributes: { type: 'checkout_session.payment.paid', livemode: true, data: { id: page.id, type: 'checkout_session', attributes: { reference_number: page.ref, payments: [{ id: `pay_${page.id}`, attributes: { amount: page.amount, currency: 'PHP', status: 'paid' } }] } } } } });
          const sig = createHmac('sha256', PAY.PAYMONGO_WEBHOOK_SECRET).update(`1700000000.${body}`).digest('hex');
          // PayMongo sends the buyer back first and tells the server a moment later, sometimes twice.
          for (const ms of [1500, 1900]) setTimeout(() => { void webhook(new Request('https://x', { method: 'POST', body, headers: { 'Paymongo-Signature': `t=1700000000,te=,li=${sig}` } }), { env: (n) => PAY[n], paid }).then((r) => r.text()).then((x) => state.calls.push(`webhook ${x}`)); }, ms);
          res.writeHead(302, { location: page.back }); res.end(); return;
        }
        res.writeHead(200, { 'content-type': 'text/html' }); res.end(`<title>PayMongo</title><h1>Pay ${page.amount / 100}</h1><a href="${req.url}?pay">Pay now</a>`);
        return;
      }
      const url = new URL(req.url, 'https://x');
      const raw = Buffer.concat(chunks);
      const json = () => (raw.length ? JSON.parse(raw.toString()) : {});
      const uid = tokens.get((req.headers.authorization ?? '').replace('Bearer ', '')) ?? null;
      try {
        const p = url.pathname;
        if (p === '/auth/v1/settings') { send(200, { external: { google: false } }); return; }
        if (state.captcha && ['/auth/v1/signup', '/auth/v1/recover', '/auth/v1/resend', '/auth/v1/otp'].includes(p) || (state.captcha && p === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password')) {
          const pass = json().gotrue_meta_security?.captcha_token;
          if (!pass?.startsWith('pass-') || passes.has(pass)) { state.calls.push('captcha reused'); send(400, { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (timeout-or-duplicate)' }); return; }
          passes.add(pass);
        }
        if (p === '/auth/v1/recover' || p === '/auth/v1/resend' || p === '/auth/v1/otp') { mail(json().email); send(200, {}); return; }
        if (p === '/auth/v1/verify') {
          const b = json();
          const u = (await db.query('update auth.users set email_confirmed_at = now() where email = $1 returning id, email', [b.email])).rows[0];
          if (!u || state.codes[b.email] !== b.token) { send(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' }); return; }
          delete state.codes[b.email]; send(200, session(u)); return;
        }
        if (p === '/auth/v1/signup' && state.confirm) {
          const b = json();
          const old = (await db.query('select id from auth.users where email = $1', [b.email])).rows[0];
          const u = old ?? (await db.query('insert into auth.users(email, password, email_confirmed_at) values ($1, $2, null) returning id', [b.email, b.password])).rows[0];
          if (!old) mail(b.email);
          send(200, { id: u.id, email: b.email, aud: 'authenticated', app_metadata: {}, user_metadata: {}, identities: old ? [] : [{ id: u.id }], created_at: new Date().toISOString() }); return;
        }
        if (p === '/auth/v1/signup') {
          const b = json();
          const u = (await db.query('insert into auth.users(email, password) values ($1, $2) returning id, email', [b.email, b.password])).rows[0];
          send(200, session(u)); return;
        }
        if (p === '/auth/v1/token') {
          const b = json();
          const u = (url.searchParams.get('grant_type') === 'refresh_token' ? await db.query('select id, email from auth.users where id = $1', [b.refresh_token]) : await db.query('select id, email from auth.users where email = $1 and password = $2', [b.email, b.password])).rows[0];
          const at = u && (await db.query('select banned_until > now() as banned, email_confirmed_at is null as fresh from auth.users where id = $1', [u.id])).rows[0];
          if (at?.banned) send(400, { code: 400, error_code: 'user_banned', msg: 'User is banned' });
          else if (at?.fresh && state.confirm) send(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
          else if (u) send(200, session(u)); else send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
          return;
        }
        if (p === '/auth/v1/logout') { send(204); return; }
        if (p === '/auth/v1/user' && req.method === 'PUT') await db.query('update auth.users set password = $2 where id = $1', [uid, json().password]);
        if (p === '/auth/v1/user') { const u = (await db.query('select id, email from auth.users where id = $1', [uid])).rows[0]; if (u) send(200, session(u).user); else send(401, { msg: 'no user' }); return; }

        if (p === '/functions/v1/create-checkout') {
          await run(req, raw, checkout, {
            fetch: async (_, init) => {
              const a = JSON.parse(init.body).data.attributes; const id = `cs_${randomUUID().replaceAll('-', '')}`;
              state.pages[id] = { id, ref: a.reference_number, amount: a.line_items[0].amount, back: a.success_url };
              return new Response(JSON.stringify({ data: { id, attributes: { checkout_url: `https://checkout.paymongo.com/${id}` } } }));
            },
            player: async (t) => (tokens.has(t) ? { id: tokens.get(t), admin: false } : null),
            request: async (t, pkg) => as(tokens.get(t), async () => (await db.query('select * from public.create_payment_request($1)', [pkg])).rows[0]).catch((e) => ({ error: e.message })),
            attach: async (...x) => db.query('select public.paymongo_attach($1, $2, $3, $4)', x).then(() => ({}), (e) => ({ error: e.message })),
            cancel: async (t, id) => { await as(tokens.get(t), () => db.query('select public.cancel_payment_request($1)', [id])); },
          }, res, head);
          return;
        }

        let m = /^\/rest\/v1\/rpc\/(\w+)$/.exec(p);
        if (m) {
          state.calls.push(m[1]);
          const b = json(); const keys = Object.keys(b);
          const shape = (await db.query('select proretset as many, prorettype::regtype::text as type from pg_proc where proname = $1 and pronamespace = \'public\'::regnamespace', [m[1]])).rows[0];
          if (!shape) { send(404, { code: 'PGRST202', message: `Could not find the function public.${m[1]}` }); return; }
          const values = keys.map((k) => (b[k] !== null && typeof b[k] === 'object' && !Array.isArray(b[k]) ? JSON.stringify(b[k]) : b[k]));
          const rows = await as(uid, async () => (await db.query(`select * from public.${name(m[1])}(${keys.map((k, i) => `${name(k)} => $${i + 1}`).join(', ')})`, values)).rows);
          send(200, shape.many ? rows : shape.type === 'void' ? null : rows[0][m[1]]);
          return;
        }

        m = /^\/rest\/v1\/(\w+)$/.exec(p);
        if (m) {
          const table = `public.${name(m[1])}`;
          const where = []; const values = [];
          for (const [k, v] of url.searchParams) {
            if (['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)) continue;
            const [, op, x] = /^(eq|in|ilike)\.(.*)$/s.exec(v) ?? [];
            if (op === 'in') { values.push(x.slice(1, -1).split(',').map((s) => s.replace(/^"|"$/g, ''))); where.push(`${name(k)}::text = any($${values.length})`); } else { values.push(x); where.push(`${name(k)}::text ${op === 'ilike' ? 'ilike' : '='} $${values.length}`); }
          }
          const cond = where.length ? ` where ${where.join(' and ')}` : '';
          const cols = (url.searchParams.get('select') ?? '*').split(',').map((c) => (c.trim() === '*' ? '*' : name(c.trim()))).join(', ');
          const one = /pgrst\.object/.test(req.headers.accept ?? '');
          let rows = [];
          if (req.method === 'GET') {
            const order = (url.searchParams.get('order') ?? '').split(',').filter(Boolean).map((o) => { const [c, d] = o.split('.'); return `${name(c)} ${d === 'desc' ? 'desc' : 'asc'}`; }).join(', ');
            rows = await as(uid, async () => (await db.query(`select ${cols} from ${table}${cond}${order ? ` order by ${order}` : ''} limit ${Number(url.searchParams.get('limit') ?? 1000)}`, values)).rows);
          } else if (req.method === 'POST') {
            const list = [].concat(json());
            for (const row of list) {
              const ks = Object.keys(row);
              const ret = /return=representation/.test(req.headers.prefer ?? '');
              rows.push(...await as(uid, async () => (await db.query(`insert into ${table}(${ks.map(name).join(', ')}) values (${ks.map((_, i) => `$${i + 1}`).join(', ')})${/resolution=ignore/.test(req.headers.prefer ?? '') ? ' on conflict do nothing' : ''}${ret ? ` returning ${cols}` : ''}`, ks.map((k) => row[k]))).rows));
            }
          } else if (req.method === 'DELETE') await as(uid, () => db.query(`delete from ${table}${cond}`, values));
          else if (req.method === 'PATCH') { const b = json(); const ks = Object.keys(b); await as(uid, () => db.query(`update ${table} set ${ks.map((k, i) => `${name(k)} = $${values.length + i + 1}`).join(', ')}${cond}`, [...values, ...ks.map((k) => (typeof b[k] === 'object' ? JSON.stringify(b[k]) : b[k]))])); }
          if (one && rows.length !== 1) { send(406, { code: 'PGRST116', message: 'No row', details: `The result contains ${rows.length} rows` }); return; }
          send(200, one ? rows[0] : rows); return;
        }

        m = /^\/storage\/v1\/object\/list\/(\w+)$/.exec(p);
        if (m) { const b = json(); const rows = await as(uid, async () => (await db.query('select name from storage.objects where bucket_id = $1 and name like $2 order by name desc', [m[1], `${b.prefix}/%`])).rows); send(200, rows.map((r) => ({ name: r.name.split('/').pop() }))); return; }
        m = /^\/storage\/v1\/object\/(\w+)$/.exec(p);
        if (m && req.method === 'DELETE') { const b = json(); const rows = await as(uid, async () => (await db.query('delete from storage.objects where bucket_id = $1 and name = any($2) returning name', [m[1], b.prefixes])).rows); send(200, rows); return; }
        m = /^\/storage\/v1\/object\/(\w+)\/(.+)$/.exec(p);
        if (m && req.method === 'POST') { await as(uid, () => db.query('insert into storage.objects(bucket_id, name) values ($1, $2)', [m[1], decodeURIComponent(m[2])])); send(200, { Key: `${m[1]}/${m[2]}` }); return; }
        send(404, { message: `Not made: ${req.method} ${p}` });
      } catch (e) { send(e.code === '42501' ? 403 : 400, { code: e.code, message: e.message }); }
    });
  });
  return new Promise((ok) => { server.listen(port, '127.0.0.1', () => ok({ state, close: () => server.close() })); });
}
