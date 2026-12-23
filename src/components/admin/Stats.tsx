'use client';
import { useEffect, useState } from 'react';
import { SegmentedControl, SkeletonList } from '@/components/ui';
import { adminStats, type Stats as Data } from '@/lib/supabase/insights';
import { DECK_BY_ID, type DeckId } from '@/lib/game/decks';

type Span = '7' | '30' | '90';
const SIZES = ['0-4', '5-9', '10-19', '20-39', '40-79', '80+'] as const;
const DAY = new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** One line with a bar behind the number, so sizes can be compared at a glance. */
function Row({ label, n, max, note }: { label: string; n: number; max: number; note?: string }) {
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-3 text-base"><span className="font-bold">{label}</span><span className="shrink-0 tabular-nums"><b>{n.toLocaleString('en-PH')}</b>{note && <span className="ml-2 text-sm text-muted">{note}</span>}</span></div>
      <div aria-hidden className="mt-1.5 h-2 rounded-full bg-raised"><div className="h-2 rounded-full bg-accent" style={{ width: `${max > 0 ? Math.round((n / max) * 100) : 0}%` }} /></div>
    </li>
  );
}

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <section className="mt-7"><h2 className="text-2xl">{title}</h2>{hint && <p className="text-sm text-muted">{hint}</p>}<ul className="mt-2">{children}</ul></section>;
}

/** Counts only. Nothing here can be traced to one player. */
export function Stats() {
  const [span, setSpan] = useState<Span>('30');
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setData(null); setError(null);
    void adminStats(Number(span)).then((r) => { if (!live) return; if (r.ok && r.data) setData(r.data); else setError(r.error ?? 'Could not load the numbers.'); });
    return () => { live = false; };
  }, [span]);

  const total = (k: 'signups' | 'started' | 'finished') => data?.days.reduce((a, d) => a + d[k], 0) ?? 0;
  const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : undefined);
  const ends = SIZES.map((s) => ({ s, n: (data?.ends[`finish:${s}`] ?? 0) + (data?.ends[`quit:${s}`] ?? 0) }));
  const maxEnd = Math.max(0, ...ends.map((e) => e.n));
  const busy = data?.days.filter((d) => d.signups || d.started || d.finished).slice(-14).reverse() ?? [];
  const maxDeck = Math.max(0, ...(data?.decks.map((d) => d.n) ?? []));

  return (
    <div>
      <SegmentedControl<Span> label="Time range" value={span} onChange={setSpan} options={[{ id: '7', label: '7 days' }, { id: '30', label: '30 days' }, { id: '90', label: '90 days' }]} />
      {error && <p className="py-4 text-lg font-bold text-danger">{error}</p>}
      {!data && !error && <div className="mt-4"><SkeletonList /></div>}
      {data && (
        <>
          <dl className="mt-5 grid grid-cols-3 gap-3">
            {[['Sign-ups', total('signups')], ['Games started', total('started')], ['Games finished', total('finished')]].map(([l, v]) => (
              <div key={l as string} className="border-t-2 border-line pt-2"><dd className="display text-4xl tabular-nums">{(v as number).toLocaleString('en-PH')}</dd><dt className="text-sm leading-tight text-muted">{l}</dt></div>
            ))}
          </dl>

          <Block title="From sign-up to first game" hint="New accounts in this period, and how far they got.">
            {([['Made an account', data.steps.accounts], ['Picked a nickname', data.steps.named], ['Passed the age check', data.steps.adult], ['Started a game', data.steps.started], ['Finished 5 cards or more', data.steps.finished]] as const).map(([l, n], i) => (
              <Row key={l} label={l} n={n} max={data.steps.accounts} note={i ? pct(n, data.steps.accounts) : undefined} />
            ))}
          </Block>

          <Block title="When games end" hint={`Cards played before the end. ${data.left} ${data.left === 1 ? 'game was' : 'games were'} left without a recap.`}>
            {maxEnd === 0 ? <li className="py-2 text-base text-muted">No finished games yet.</li> : ends.map((e) => <Row key={e.s} label={`${e.s} cards`} n={e.n} max={maxEnd} />)}
          </Block>

          <Block title="Decks unlocked">
            {data.decks.length === 0 ? <li className="py-2 text-base text-muted">None in this period.</li> : data.decks.map((d) => <Row key={d.id} label={DECK_BY_ID[d.id.replace(/^deck-/, '') as DeckId]?.name ?? d.id} n={d.n} max={maxDeck} />)}
          </Block>

          <section className="mt-7">
            <h2 className="text-2xl">Day by day</h2>
            {busy.length === 0 ? <p className="py-2 text-base text-muted">Nothing yet.</p> : (
              <table className="mt-2 w-full text-left text-base tabular-nums">
                <thead><tr className="text-sm text-muted"><th className="py-1 font-bold">Day</th><th className="py-1 text-right font-bold">Sign-ups</th><th className="py-1 text-right font-bold">Started</th><th className="py-1 text-right font-bold">Finished</th></tr></thead>
                <tbody>{busy.map((d) => <tr key={d.day} className="border-t-2 border-line/60"><td className="py-2 font-bold">{DAY.format(new Date(d.day))}</td><td className="py-2 text-right">{d.signups}</td><td className="py-2 text-right">{d.started}</td><td className="py-2 text-right">{d.finished}</td></tr>)}</tbody>
              </table>
            )}
          </section>
          {data.deleted > 0 && <p className="mt-5 text-base text-muted">{data.deleted} {data.deleted === 1 ? 'account was' : 'accounts were'} deleted.</p>}
          <p className="mt-5 text-sm text-muted">Games are counted from 23 December 2026. Games played with no internet are added later.</p>
        </>
      )}
    </div>
  );
}
