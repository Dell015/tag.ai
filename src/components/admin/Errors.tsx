'use client';
import { useCallback, useEffect, useState } from 'react';
import { Button, ConfirmSheet, EmptyState, SkeletonList, Spot, toast } from '@/components/ui';
import { adminClearError, adminErrors, type AppError } from '@/lib/supabase/insights';

const WHEN = new Intl.DateTimeFormat('en-PH', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Crashes sent by the app, newest first. The same crash on many phones is one row with a count. */
export function Errors() {
  const [items, setItems] = useState<AppError[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const load = useCallback(async () => { const r = await adminErrors(); if (r.ok) { setItems(r.data ?? []); setError(null); } else setError(r.error ?? 'Could not load the errors.'); }, []);
  useEffect(() => { void load(); }, [load]);
  const clear = async (id: number | null) => {
    const r = await adminClearError(id);
    if (!r.ok) { toast(r.error ?? 'Could not remove it.', { tone: 'warn' }); return; }
    void load();
  };
  if (error) return <p className="py-4 text-lg font-bold text-danger">{error}</p>;
  if (!items) return <SkeletonList />;
  if (items.length === 0) return <EmptyState art={<Spot name="bubble" />} title="No errors" body="Crashes on any phone show up here." />;
  return (
    <div>
      <p className="text-base text-muted">Copy an error and send it to whoever fixes the code.</p>
      <ul className="mt-3 space-y-3">
        {items.map((e) => (
          <li key={e.id} className="rounded-2xl border-2 border-line/60 bg-panel p-4">
            <p className="break-words text-lg font-extrabold leading-snug">{e.message}</p>
            <p className="mt-1 text-base text-muted">{e.hits} {e.hits === 1 ? 'time' : 'times'} on {e.place || 'an unknown screen'}. Last: {WHEN.format(new Date(e.lastAt))}.</p>
            <p className="mt-1 break-words text-sm text-muted">{e.device}. Version {e.build}. {e.spot}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => { void navigator.clipboard.writeText(`${e.message}\n${e.place}\n${e.spot}\n${e.device}, version ${e.build}, ${e.hits} times`).then(() => toast('Copied', { tone: 'ok' }), () => toast('Could not copy.', {})); }}>Copy</Button>
              <Button variant="secondary" onClick={() => void clear(e.id)}>Fixed</Button>
            </div>
          </li>
        ))}
      </ul>
      <Button className="mt-4" full variant="secondary" onClick={() => setAsk(true)}>Clear all</Button>
      <ConfirmSheet open={ask} title="Clear all errors?" body="They come back if they happen again." confirmLabel="Clear all" danger onConfirm={() => void clear(null)} onClose={() => setAsk(false)} />
    </div>
  );
}
