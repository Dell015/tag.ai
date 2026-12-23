'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Button, Chip, ConfirmSheet, Sheet, SkeletonList, TextField, toast } from '@/components/ui';
import { Select } from '@/components/ui/Select';
import { KIND_META, type CardKind } from '@/lib/game/card-kinds';
import { DECK_BY_ID, type DeckId } from '@/lib/game/decks';
import { PRESET_TOPICS, PRESET_TOPIC_TAGS, topicLabel } from '@/lib/game/comfort-filters';
import { refreshContent } from '@/lib/content-sync';
import { MONTHLY_MAX, MONTHLY_MIN, adminMonthly, adminPublishMonthly, type MonthlyPost, type MonthlyState } from '@/lib/supabase/monthly';

const NAME = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthName = (m: string) => NAME.format(new Date(`${m}T00:00:00Z`));

/** This month and the three before it, in Manila time. Last month first, because that is the one to do. */
export function monthChoices(now = new Date()): { id: string; label: string }[] {
  const manila = new Date(now.getTime() + 8 * 3600_000);
  return [1, 0, 2, 3].map((back) => {
    const id = new Date(Date.UTC(manila.getUTCFullYear(), manila.getUTCMonth() - back, 1)).toISOString().slice(0, 10);
    return { id, label: back === 0 ? `${monthName(id)} (so far)` : monthName(id) };
  });
}

type Fix = { text: string; topics: string[] };

/** Pick the cards of the month from the feed, fix the words, and put them live as one deck (D102). */
export function Monthly() {
  const months = useMemo(() => monthChoices(), []);
  const [month, setMonth] = useState(months[0].id);
  const [state, setState] = useState<MonthlyState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [fixes, setFixes] = useState<Record<string, Fix>>({});
  const [edit, setEdit] = useState<MonthlyPost | null>(null);
  const [coins, setCoins] = useState('50');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setState(null); setPicked([]); setFixes({});
    const r = await adminMonthly(month);
    if (r.ok && r.data) { setState(r.data); setError(null); } else setError(r.error ?? 'Could not load the posts.');
  }, [month]);
  useEffect(() => { void load(); }, [load]);

  const fixOf = (p: MonthlyPost): Fix => fixes[p.id] ?? { text: p.body, topics: [] };
  const setFix = (id: string, patch: Partial<Fix>) => { const p = state?.posts.find((x) => x.id === id); if (p) setFixes((f) => ({ ...f, [id]: { ...(f[id] ?? { text: p.body, topics: [] }), ...patch } })); };
  const toggle = (id: string) => setPicked((v) => (v.includes(id) ? v.filter((x) => x !== id) : v.length >= MONTHLY_MAX ? v : [...v, id]));
  const each = Number(coins || 0);
  const publish = async () => {
    if (!state) return;
    setBusy(true);
    const chosen = state.posts.filter((p) => picked.includes(p.id));
    const r = await adminPublishMonthly(month, chosen.map((p) => ({ post: p.id, ...fixOf(p) })), each);
    setBusy(false); setAsk(false);
    if (!r.ok) { toast(r.error ?? 'Could not publish.', { tone: 'warn' }); return; }
    toast(`${monthName(month)} is live with ${r.data?.cards ?? chosen.length} cards`, { tone: 'ok' });
    await refreshContent(true);
    void load();
  };

  const closed = !!state && (state.published || (!!state.last && state.last >= month));
  const ready = picked.length >= MONTHLY_MIN && each <= 300;
  return (
    <div>
      <p className="text-base text-muted">Pick {MONTHLY_MIN} to {MONTHLY_MAX} cards from the feed. They become the Monthly deck, free for everyone, with the writer&apos;s name. The cards from the deck before it move into their own decks and stay.</p>
      <div className="mt-4"><Select label="Month" value={month} onChange={(e) => setMonth(e.target.value)} options={months} /></div>
      {error && <p role="alert" className="py-4 text-lg font-bold text-danger">{error}</p>}
      {!state && !error && <div className="mt-4"><SkeletonList /></div>}
      {state && state.live.length > 0 && (
        <details className="mt-4 rounded-2xl border-2 border-line/60 bg-panel p-4">
          <summary className="cursor-pointer text-lg font-extrabold">Live now: {state.last ? monthName(state.last) : 'Monthly'}, {state.live.length} cards</summary>
          <ul className="mt-2 space-y-2 text-base">{state.live.map((c) => <li key={c.id}>{c.text} <span className="text-muted">{c.by ? `by ${c.by}, ` : ''}{c.id}</span></li>)}</ul>
          <p className="mt-2 text-sm text-muted">To take one out, find it in Admin, Cards.</p>
        </details>
      )}
      {closed && <p className="mt-4 rounded-xl border-2 border-line p-3 text-base font-bold">{state?.published ? `${monthName(month)} is done.` : 'A newer deck is already out.'} Pick another month.</p>}
      {state && !closed && (
        <>
          {state.posts.length < MONTHLY_MIN && <p className="mt-4 rounded-xl border-2 border-line p-3 text-base">Only {state.posts.length} {state.posts.length === 1 ? 'post' : 'posts'} to pick from. You need {MONTHLY_MIN}. You can post cards yourself in Cards.</p>}
          <ul className="mt-4 space-y-3">
            {state.posts.map((p) => {
              const on = picked.includes(p.id);
              const f = fixOf(p);
              return (
                <li key={p.id} className={`rounded-2xl border-2 p-4 ${on ? 'border-accent bg-accent/10' : 'border-line/60 bg-panel'}`}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(p.id)} className="w-full text-left">
                    <span className="block text-lg font-bold leading-snug [overflow-wrap:anywhere]">{f.text}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-2 text-base text-muted">
                      <Badge tone="line">{KIND_META[p.kind as CardKind]?.label ?? p.kind}</Badge><Badge tone="line">{DECK_BY_ID[p.deckId as DeckId]?.name ?? p.deckId}</Badge>
                      <span>{p.name}, {p.counted} of {p.cheers} {p.cheers === 1 ? 'cheer counts' : 'cheers count'}{p.older ? ', older post' : ''}</span>
                    </span>
                    {f.topics.length > 0 && <span className="mt-1 block text-sm text-muted">Topics: {f.topics.map((t) => t.replace(/_/g, ' ')).join(', ')}</span>}
                  </button>
                  <div className="mt-3 flex gap-2">
                    <Button variant={on ? 'secondary' : 'primary'} disabled={!on && picked.length >= MONTHLY_MAX} onClick={() => toggle(p.id)}>{on ? 'Take out' : 'Pick'}</Button>
                    {on && <Button variant="secondary" onClick={() => setEdit(p)}>Edit</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-6"><TextField label="Coins for each writer" inputMode="numeric" helper="0 to 300. 50 coins unlock one deck. Once per writer." error={each > 300 ? 'The most is 300 coins.' : null} value={coins} maxLength={3} onChange={(e) => setCoins(e.target.value.replace(/\D/g, ''))} /></div>
          <Button size="lg" full className="mt-4" disabled={!ready || busy} onClick={() => setAsk(true)}>{picked.length < MONTHLY_MIN ? `Pick ${MONTHLY_MIN - picked.length} more` : `Publish ${picked.length} cards`}</Button>
        </>
      )}
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Edit card">
        {edit && (
          <>
            <TextField label="Card text" value={fixOf(edit).text} maxLength={160} counter onChange={(e) => setFix(edit.id, { text: e.target.value })} error={fixOf(edit).text.trim().length < 15 ? 'At least 15 characters.' : null} />
            <p className="mt-2 text-sm text-muted">Write {'{drink}'} for drink and {'{shot}'} for a shot. Non-drinking tables see a dare there.</p>
            <p className="mb-1.5 mt-4 text-base font-bold text-muted">Topics, so a table can skip it</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_TOPICS.map((t) => { const tag = PRESET_TOPIC_TAGS[t][0]; const have = fixOf(edit).topics; return <Chip key={t} selected={have.includes(tag)} onClick={() => setFix(edit.id, { topics: have.includes(tag) ? have.filter((x) => x !== tag) : [...have, tag] })}>{topicLabel(t)}</Chip>; })}
            </div>
            <div className="mt-5 pb-2"><Button size="lg" full disabled={fixOf(edit).text.trim().length < 15} onClick={() => setEdit(null)}>Done</Button></div>
          </>
        )}
      </Sheet>
      <ConfirmSheet open={ask} title={`Publish ${monthName(month)}?`} confirmLabel="Publish deck"
        body={`${picked.length} cards go live for everyone.${each > 0 ? ` Each writer gets ${each} coins and a message.` : ' Each writer gets a message.'}${state && state.editions < 3 ? ' They also get the Early contributor frame.' : ''} This cannot be undone.`}
        onConfirm={() => void publish()} onClose={() => setAsk(false)} />
    </div>
  );
}
