// notify-payment: emails the owner when a buyer says they paid for coins (D89).
// Called only by the database (trigger notify_payment on payment_requests, migration 039) with a shared secret.
// The shared secret lives in Vault; the function checks it with notify_secret_ok (migration 040).
// Secrets (Supabase dashboard, Edge Functions, Secrets): RESEND_API_KEY, ADMIN_EMAIL, optional NOTIFY_FROM (defaults to Resend's test sender, which can only send to the Resend account's own email)
// and APP_URL (adds a link to the admin page).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const manila = (iso: string) => new Date(iso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: ok } = await sb.rpc('notify_secret_ok', { p: req.headers.get('x-notify-secret') ?? '' });
  if (ok !== true) return new Response('Forbidden', { status: 403 });

  const body = await req.json().catch(() => null) as { id?: unknown; what?: unknown } | null;
  const id = typeof body?.id === 'string' ? body.id : '';
  const what = body?.what === 'receipt' ? 'receipt' : 'paid';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Bad request', { status: 400 });

  const key = Deno.env.get('RESEND_API_KEY');
  const to = Deno.env.get('ADMIN_EMAIL');
  if (!key || !to) return new Response('Email is not set up yet', { status: 503 });

  const { data: r } = await sb.from('payment_requests')
    .select('id, ref, user_id, package_id, price_php, coins, status, created_at, claimed_at, receipt_path')
    .eq('id', id).maybeSingle();
  if (!r || !r.claimed_at) return new Response('Not found', { status: 404 });
  const [{ data: u }, { data: p }] = await Promise.all([
    sb.auth.admin.getUserById(r.user_id),
    sb.from('profiles').select('username').eq('id', r.user_id).maybeSingle(),
  ]);
  const who = p?.username ? `${p.username} (${u?.user?.email ?? 'no email'})` : (u?.user?.email ?? 'A player');
  const appUrl = (Deno.env.get('APP_URL') ?? '').replace(/\/+$/, '');

  const subject = what === 'receipt'
    ? `TagAi: receipt added for ₱${r.price_php} (ref ${r.ref})`
    : `TagAi: ₱${r.price_php} for ${r.coins} coins says paid (ref ${r.ref})`;
  const lines = [
    what === 'receipt' ? 'A buyer added a receipt to their coin payment.' : 'A buyer says they paid for coins.',
    '',
    `Who: ${who}`,
    `Amount: ₱${r.price_php} for ${r.coins} coins`,
    `Reference: ${r.ref}`,
    `Says paid: ${manila(r.claimed_at)}`,
    `Receipt: ${r.receipt_path ? 'attached, open it in Admin' : 'not attached'}`,
    `Status: ${r.status}`,
    '',
    'Check your GCash, BPI or MariBank app for this amount, then approve or reject it in Admin, Payments.',
    ...(appUrl ? [`${appUrl}/me/admin`] : []),
  ];
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5">${lines.map((l) => l ? `<p style="margin:0">${esc(l)}</p>` : '<br>').join('')}</div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: Deno.env.get('NOTIFY_FROM') || 'TagAi <onboarding@resend.dev>', to: [to], subject, text: lines.join('\n'), html }),
  });
  if (!res.ok) return new Response(`Email failed: ${res.status} ${(await res.text()).slice(0, 300)}`, { status: 502 });
  return new Response('Sent', { status: 200 });
});
