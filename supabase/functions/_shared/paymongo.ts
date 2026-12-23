// The PayMongo rules both server functions share (D102). Plain code with no Deno in it, so the tests in
// src/lib/__tests__/paymongo.test.ts can run it.

export type Env = (name: string) => string | undefined;

/** What the payment page offers. Each one must be switched on in the PayMongo account. Change it with the PAYMONGO_METHODS secret. */
const METHODS = ['gcash', 'paymaya', 'qrph'];
const API = 'https://api.paymongo.com/v2/checkout_sessions';

export const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const no = (status: number, error: string) => json(status, { error });

export interface PayRequest { id: string; ref: string; price_php: number; coins: number }
export interface CheckoutParts {
  env: Env; fetch: typeof fetch;
  /** The signed in player behind this pass, or null. */
  player: (token: string) => Promise<{ id: string; admin: boolean } | null>;
  /** create_payment_request as that player, so every limit and the price come from the database. */
  request: (token: string, pkg: string) => Promise<PayRequest | { error: string }>;
  attach: (id: string, player: string, session: string, url: string) => Promise<{ error?: string }>;
  cancel: (token: string, id: string) => Promise<void>;
}

const START_FAILED = 'Online payment did not start. Pay with the QR instead.';

/** Makes a payment page for one coin package and sends back its address. */
export async function checkout(req: Request, p: CheckoutParts): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return no(405, 'Method not allowed');
  const key = p.env('PAYMONGO_SECRET_KEY') ?? '';
  const app = (p.env('APP_URL') ?? '').replace(/\/+$/, '');
  if (!/^sk_(live|test)_/.test(key) || !/^https?:\/\//.test(app)) return no(503, 'Online payment is not set up yet.');

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const player = token ? await p.player(token) : null;
  if (!player) return no(401, 'Sign in first.');
  // Test payments are not real money. Only an admin may make them, or anyone could get free coins.
  if (key.startsWith('sk_test_') && !player.admin) return no(403, 'Online payment is not open yet.');

  const body = await req.json().catch(() => null) as { package?: unknown } | null;
  const pkg = typeof body?.package === 'string' ? body.package : '';
  if (!/^[a-z0-9-]{1,40}$/.test(pkg)) return no(400, 'Pick a coin pack.');
  const r = await p.request(token, pkg);
  if ('error' in r) return no(400, r.error);

  const methods = (p.env('PAYMONGO_METHODS') ?? '').split(',').map((m) => m.trim()).filter((m) => /^[a-z_]{2,20}$/.test(m));
  let made: { id?: unknown; attributes?: { checkout_url?: unknown } } | undefined;
  try {
    const res = await p.fetch(API, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${key}:`)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { attributes: {
        line_items: [{ name: `${r.coins} TagAi coins`, amount: r.price_php * 100, currency: 'PHP', quantity: 1 }],
        payment_method_types: methods.length ? methods : METHODS,
        description: `TagAi ${r.ref}`, reference_number: r.ref,
        success_url: `${app}/shop?tab=coins&paid=${r.ref}`, cancel_url: `${app}/shop?tab=coins`,
      } } }),
    });
    if (res.ok) made = (await res.json() as { data?: typeof made }).data;
    else console.error('PayMongo refused', res.status, (await res.text()).slice(0, 500));
  } catch (e) { console.error('PayMongo not reached', String(e)); }

  const url = typeof made?.attributes?.checkout_url === 'string' ? made.attributes.checkout_url : '';
  const session = typeof made?.id === 'string' ? made.id : '';
  const kept = session && url ? await p.attach(r.id, player.id, session, url) : { error: 'no page' };
  if (kept.error) { if (session) console.error('Could not save the page', kept.error); await p.cancel(token, r.id); return no(502, START_FAILED); }
  return json(200, { url, ref: r.ref });
}

// ─── The message PayMongo sends when someone paid ────────────────────────────

const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const same = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

/**
 * Checks "Paymongo-Signature: t=time,te=test signature,li=live signature" over the exact text that arrived.
 * An old message sent again does no harm: coins are only ever added once per payment page.
 */
export async function signed(raw: string, header: string | null, secret: string, live: boolean): Promise<boolean> {
  const part = Object.fromEntries((header ?? '').split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  const given = live ? part.li : part.te;
  if (!part.t || !given || !secret) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return same(hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${part.t}.${raw}`))), given.toLowerCase());
}

type Any = Record<string, unknown>;
const obj = (x: unknown): Any => (x && typeof x === 'object' && !Array.isArray(x) ? x as Any : {});

export interface PaidEvent { type: string; live: boolean | null; session: string; payment: string | null; centavos: number | null; currency: string }
/** PayMongo's documents show the event in two shapes, so both are read. */
export function readEvent(raw: string): PaidEvent | null {
  let top: Any;
  try { top = obj(JSON.parse(raw)); } catch { return null; }
  const data = obj(top.data), at = obj(data.attributes);
  const inner = typeof at.type === 'string' ? at : typeof data.type === 'string' && data.type !== 'event' ? data : null;
  if (!inner) return null;
  const session = obj(inner.data), s = obj(session.attributes);
  const paid = (Array.isArray(s.payments) ? s.payments : []).map(obj).find((x) => obj(x.attributes).status === 'paid');
  const pay = obj(paid?.attributes);
  const live = inner.livemode ?? data.livemode ?? s.livemode;
  return {
    type: String(inner.type), live: typeof live === 'boolean' ? live : null, session: typeof session.id === 'string' ? session.id : '',
    payment: typeof paid?.id === 'string' ? paid.id : null, centavos: typeof pay.amount === 'number' && Number.isInteger(pay.amount) ? pay.amount : null, currency: String(pay.currency ?? ''),
  };
}

export interface WebhookParts { env: Env; paid: (session: string, payment: string, centavos: number) => Promise<{ answer?: string; error?: string }> }

/** Answers 200 once a message is dealt with, so PayMongo stops sending it, and 500 when our database did not answer, so it tries again. */
export async function webhook(req: Request, p: WebhookParts): Promise<Response> {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = p.env('PAYMONGO_WEBHOOK_SECRET') ?? '';
  const key = p.env('PAYMONGO_SECRET_KEY') ?? '';
  if (!secret || !/^sk_(live|test)_/.test(key)) return new Response('Not set up', { status: 503 });
  const live = key.startsWith('sk_live_');
  const raw = await req.text();
  if (!await signed(raw, req.headers.get('paymongo-signature'), secret, live)) return new Response('Bad signature', { status: 401 });
  const e = readEvent(raw);
  if (!e) return new Response('Not an event', { status: 400 });
  if (e.type !== 'checkout_session.payment.paid') return new Response('Ignored', { status: 200 });
  if (e.live !== null && e.live !== live) return new Response('Ignored, other mode', { status: 200 });
  if (!e.session || !e.payment || e.centavos === null || e.currency !== 'PHP') { console.error('Paid message without a payment', raw.slice(0, 1000)); return new Response('No payment in it', { status: 200 }); }
  const r = await p.paid(e.session, e.payment, e.centavos);
  if (r.error || !r.answer) { console.error('Could not add coins', e.session, r.error); return new Response('Try again', { status: 500 }); }
  if (r.answer !== 'paid' && r.answer !== 'already') console.error('Payment needs a look', r.answer, e.session, e.payment);
  return new Response(r.answer, { status: 200 });
}
