// create-checkout: makes a PayMongo payment page for a coin package (D102). Called by the app when a player taps Pay online.
// Deploy with "Verify JWT" OFF: the player's pass is checked here, with Supabase itself.
// Secrets (Supabase dashboard, Edge Functions, Secrets): PAYMONGO_SECRET_KEY, APP_URL, optional PAYMONGO_METHODS.
// Setup, step by step: docs/PAYMONGO_SETUP.md
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { checkout } from '../_shared/paymongo.ts';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const none = { auth: { persistSession: false } };
const server = () => createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, none);
const as = (token: string) => createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, { ...none, global: { headers: { Authorization: `Bearer ${token}` } } });

Deno.serve((req) => checkout(req, {
  env: (n) => Deno.env.get(n), fetch,
  player: async (token) => {
    const sb = server();
    const { data } = await sb.auth.getUser(token);
    if (!data.user) return null;
    const { data: a } = await sb.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    return { id: data.user.id, admin: !!a };
  },
  request: async (token, pkg) => {
    const { data, error } = await as(token).rpc('create_payment_request', { p_package: pkg });
    const row = Array.isArray(data) ? data[0] : data;
    return error || !row ? { error: error?.message ?? 'Could not start the payment.' } : row;
  },
  attach: async (id, player, session, url) => {
    const { error } = await server().rpc('paymongo_attach', { p_id: id, p_user: player, p_session: session, p_url: url });
    return { error: error?.message };
  },
  cancel: async (token, id) => { await as(token).rpc('cancel_payment_request', { p_id: id }); },
}));
