/**
 * A throwaway copy of the TagAi database, made by running every file in supabase/migrations inside this process.
 * The parts Supabase itself brings (auth, storage, cron, net, vault) are small stand-ins.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));

const SUPABASE = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema extensions; create schema storage; create schema cron; create schema net; create schema vault;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, password text, created_at timestamptz default now(), email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}', banned_until timestamptz);
create table auth.sessions(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
create table storage.buckets(id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, created_at timestamptz default now());
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated; grant select, insert, update, delete on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
create table cron.job(jobid bigserial primary key, jobname text, schedule text, command text);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job(jobname, schedule, command) values (n, s, c) returning jobid $$;
create function cron.unschedule(j bigint) returns boolean language sql as $$ delete from cron.job where jobid = j returning true $$;
create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int) returns bigint language sql as $$ select 1::bigint $$;
create function extensions.gen_random_bytes(n int) returns bytea language sql as $$ select decode(repeat('ab', n), 'hex') $$;
create table vault.secrets(name text, secret text); create table vault.decrypted_secrets(name text, decrypted_secret text);
create function vault.create_secret(a text, b text, c text default '') returns uuid language sql as $$ select gen_random_uuid() $$;
create publication supabase_realtime;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public revoke execute on functions from public;`;

/** Decks and shop items were first added by hand (supabase/seed), so the migrations expect them. */
const SEED = `
insert into public.decks(id, name, blurb, price, ready, adult, includes_adult) select x, x, x, 1, true, x = 'adult', x = 'chaos' from unnest(array['icebreaker','family','life','deep','barkada','lovers','spicy','adult','chaos','social']) x on conflict do nothing;
insert into public.shop_items(id, kind, name, price, description) values ('frame-stripe','frame','Stripe frame',30,''), ('back-tahanan','back','Tahanan back',40,''), ('theme-red','theme','Red theme',40,'') on conflict do nothing;
insert into public.shop_items(id, kind, name, price, description) select 'pack-' || x, 'pack', x, 49, '' from unnest(array['afterdark','deep','nodares','office','outing','pasko','pulutan','videoke']) x on conflict do nothing;`;

/** These only move card text around. The app ships with the same cards, so a failure here is fine and expected. */
const CARDS_ONLY = new Set(['006', '032', '033', '034', '035', '038', '041', '043', '046']);

export async function makeDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  // 001 was replaced by 002 and must not run (see the note at the top of 002).
  for (const file of readdirSync(DIR).filter((f) => f.endsWith('.sql') && !f.startsWith('001')).sort()) {
    if (file.startsWith('003')) await db.exec(SEED);
    try {
      await db.exec(readFileSync(DIR + file, 'utf8').replace(/create extension[^;]*;/gi, ''));
    } catch (e) {
      await db.exec('rollback').catch(() => undefined);
      if (!CARDS_ONLY.has(file.slice(0, 3))) throw new Error(`${file}: ${e.message}`);
    }
  }
  return db;
}
