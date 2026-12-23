import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { checkout, readEvent, signed, webhook, type CheckoutParts } from '../../../supabase/functions/_shared/paymongo';
import { isPayPage, payOnlineFor } from '@/lib/supabase/pay-online';

const LIVE = 'sk_live_abc', TEST = 'sk_test_abc', HOOK = 'whsk_secret';
const envOf = (v: Record<string, string>) => (n: string) => v[n];
const session = (over: Record<string, unknown> = {}, amount = 1000) => ({
  id: 'cs_123456', type: 'checkout_session',
  attributes: { reference_number: 'TG-ABCDE', status: 'active', payments: [{ id: 'pay_0', attributes: { amount, status: 'failed' } }, { id: 'pay_1', attributes: { amount, currency: 'PHP', status: 'paid' } }], ...over },
});
const event = (type = 'checkout_session.payment.paid', livemode = true, s = session()) => JSON.stringify({ data: { id: 'evt_1', type: 'event', attributes: { type, livemode, data: s } } });
const sign = (raw: string, part: 'li' | 'te' = 'li', secret = HOOK, t = '1700000000') => {
  const h = createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  return `t=${t},te=${part === 'te' ? h : ''},li=${part === 'li' ? h : ''}`;
};

describe('the message from PayMongo', () => {
  it('is read in both shapes PayMongo documents', () => {
    const want = { type: 'checkout_session.payment.paid', live: true, session: 'cs_123456', payment: 'pay_1', centavos: 1000, currency: 'PHP' };
    expect(readEvent(event())).toEqual(want);
    expect(readEvent(JSON.stringify({ data: { id: 'evt_1', type: 'checkout_session.payment.paid', livemode: true, data: session() } }))).toEqual(want);
  });
  it('is nothing when it is not an event', () => {
    expect(readEvent('hello')).toBeNull();
    expect(readEvent('[]')).toBeNull();
    expect(readEvent('{"data":{"type":"event","attributes":{}}}')).toBeNull();
  });
  it('needs the right signature over the exact text', async () => {
    const raw = event();
    expect(await signed(raw, sign(raw), HOOK, true)).toBe(true);
    expect(await signed(`${raw} `, sign(raw), HOOK, true)).toBe(false);
    expect(await signed(raw, sign(raw, 'li', 'other'), HOOK, true)).toBe(false);
    expect(await signed(raw, sign(raw).replace('t=1700000000', 't=1700000001'), HOOK, true)).toBe(false);
    for (const h of [null, '', 't=1,li=', 'li=abc', 'nonsense']) expect(await signed(raw, h, HOOK, true)).toBe(false);
  });
  it('a test signature does not pass for real money', async () => {
    const raw = event();
    expect(await signed(raw, sign(raw, 'te'), HOOK, true)).toBe(false);
    expect(await signed(raw, sign(raw, 'te'), HOOK, false)).toBe(true);
  });
});

describe('paymongo-webhook', () => {
  const run = async (raw: string, header: string, answer: { answer?: string; error?: string } = { answer: 'paid' }, env: Record<string, string> = { PAYMONGO_SECRET_KEY: LIVE, PAYMONGO_WEBHOOK_SECRET: HOOK }) => {
    const paid = vi.fn(async () => answer);
    const res = await webhook(new Request('https://x.test', { method: 'POST', body: raw, headers: { 'Paymongo-Signature': header } }), { env: envOf(env), paid });
    return { status: res.status, paid };
  };
  it('adds the coins for a signed payment', async () => {
    const r = await run(event(), sign(event()));
    expect(r.status).toBe(200);
    expect(r.paid).toHaveBeenCalledWith('cs_123456', 'pay_1', 1000);
  });
  it('refuses a bad signature and never touches the coins', async () => {
    const r = await run(event(), sign(event(), 'li', 'guess'));
    expect(r.status).toBe(401);
    expect(r.paid).not.toHaveBeenCalled();
  });
  it('ignores other events, test events in live mode and messages with no payment', async () => {
    const none = event('checkout_session.payment.paid', true, session({ payments: [] }));
    for (const raw of [event('payment.failed'), event('checkout_session.payment.paid', false), none, event('checkout_session.payment.paid', true, session({ payments: [{ id: 'pay_1', attributes: { amount: 1000, currency: 'USD', status: 'paid' } }] }))]) {
      const r = await run(raw, sign(raw));
      expect(r.status).toBe(200);
      expect(r.paid).not.toHaveBeenCalled();
    }
  });
  it('asks PayMongo to try again when the database did not answer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await run(event(), sign(event()), { error: 'down' })).status).toBe(500);
    expect((await run(event(), sign(event()), { answer: 'unknown' })).status).toBe(200);
    vi.restoreAllMocks();
  });
  it('does nothing before it is set up', async () => {
    expect((await run(event(), sign(event()), undefined, {})).status).toBe(503);
  });
});

describe('create-checkout', () => {
  const parts = (over: Partial<CheckoutParts> = {}, key = LIVE) => {
    const sent = vi.fn<(url: unknown, init?: RequestInit) => Promise<Response>>(async () => new Response(JSON.stringify({ data: { id: 'cs_123456', attributes: { checkout_url: 'https://checkout.paymongo.com/abc' } } }), { status: 200 }));
    const p: CheckoutParts = {
      env: envOf({ PAYMONGO_SECRET_KEY: key, APP_URL: 'https://tag.test/' }), fetch: sent as unknown as typeof fetch,
      player: async (t) => (t === 'good' ? { id: 'u1', admin: false } : t === 'boss' ? { id: 'u2', admin: true } : null),
      request: async () => ({ id: 'r1', ref: 'TG-ABCDE', price_php: 10, coins: 50 }), attach: vi.fn(async () => ({})), cancel: vi.fn(async () => undefined), ...over,
    };
    return { p, sent };
  };
  const ask = (token = 'good', body: unknown = { package: 'starter' }) => new Request('https://x.test', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) });

  it('makes a page with the price from the database', async () => {
    const { p, sent } = parts();
    const res = await checkout(ask(), p);
    expect(await res.json()).toEqual({ url: 'https://checkout.paymongo.com/abc', ref: 'TG-ABCDE' });
    const [url, init] = sent.mock.calls[0];
    expect(url).toBe('https://api.paymongo.com/v2/checkout_sessions');
    const a = JSON.parse(String(init?.body)).data.attributes;
    expect(a.line_items).toEqual([{ name: '50 TagAi coins', amount: 1000, currency: 'PHP', quantity: 1 }]);
    expect(a).toMatchObject({ reference_number: 'TG-ABCDE', success_url: 'https://tag.test/shop?tab=coins&paid=TG-ABCDE', payment_method_types: ['gcash', 'paymaya', 'qrph'] });
    expect((init?.headers as Record<string, string>).Authorization).toBe(`Basic ${Buffer.from(`${LIVE}:`).toString('base64')}`);
    expect(p.attach).toHaveBeenCalledWith('r1', 'u1', 'cs_123456', 'https://checkout.paymongo.com/abc');
  });
  it('needs a signed in player, and test keys only work for admins', async () => {
    expect((await checkout(ask(''), parts().p)).status).toBe(401);
    expect((await checkout(ask('stolen'), parts().p)).status).toBe(401);
    expect((await checkout(ask('good'), parts({}, TEST).p)).status).toBe(403);
    expect((await checkout(ask('boss'), parts({}, TEST).p)).status).toBe(200);
  });
  it('refuses odd packages and passes on what the database says', async () => {
    expect((await checkout(ask('good', { package: "x'; drop" }), parts().p)).status).toBe(400);
    expect((await checkout(ask('good', null), parts().p)).status).toBe(400);
    const res = await checkout(ask(), parts({ request: async () => ({ error: 'Too many requests today. Try again tomorrow.' }) }).p);
    expect(await res.json()).toEqual({ error: 'Too many requests today. Try again tomorrow.' });
  });
  it('closes the request when PayMongo says no, cannot be reached, or the page cannot be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const over of [{ fetch: (async () => new Response('{}', { status: 400 })) as unknown as typeof fetch }, { fetch: (async () => { throw new Error('down'); }) as unknown as typeof fetch }, { attach: async () => ({ error: 'x' }) }]) {
      const { p } = parts(over);
      expect((await checkout(ask(), p)).status).toBe(502);
      expect(p.cancel).toHaveBeenCalledWith('good', 'r1');
    }
    vi.restoreAllMocks();
  });
  it('does nothing before it is set up, and answers the browser check', async () => {
    expect((await checkout(ask(), parts({ env: envOf({}) }).p)).status).toBe(503);
    expect((await checkout(new Request('https://x.test', { method: 'OPTIONS' }), parts().p)).status).toBe(204);
  });
});

describe('in the app', () => {
  it('is off without the setting', () => { expect(payOnlineFor(true)).toBe(false); });
  it('only opens PayMongo pages', () => {
    expect(isPayPage('https://checkout.paymongo.com/abc')).toBe(true);
    for (const u of ['http://checkout.paymongo.com/abc', 'https://paymongo.com.evil.test/', 'https://evilpaymongo.com/', 'javascript:alert(1)', '', null]) expect(isPayPage(u), String(u)).toBe(false);
  });
});
