// paymongo-webhook: PayMongo calls this when a payment page was paid. It checks the signature and adds the coins once (D102).
// Deploy with "Verify JWT" OFF: PayMongo has no Supabase pass. The signature is what proves the message is real.
// Secrets (Supabase dashboard, Edge Functions, Secrets): PAYMONGO_SECRET_KEY, PAYMONGO_WEBHOOK_SECRET.
// Setup, step by step: docs/PAYMONGO_SETUP.md
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { webhook } from '../_shared/paymongo.ts';

Deno.serve((req) => webhook(req, {
  env: (n) => Deno.env.get(n),
  paid: async (session, payment, centavos) => {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc('paymongo_paid', { p_session: session, p_payment: payment, p_centavos: centavos });
    return { answer: typeof data === 'string' ? data : undefined, error: error?.message };
  },
}));
