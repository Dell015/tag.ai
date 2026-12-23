'use client';
import { useCallback, useEffect, useState } from 'react';
import { Avatar, Badge, Button, Chip, ConfirmSheet, Sheet, SkeletonList, TextField, toast } from '@/components/ui';
import { BLOCK_REASONS, adminBlockPlayer, adminFindPlayers, adminUnblockPlayer, type AdminPlayer } from '@/lib/supabase/moderation';

/** Asks why, then blocks. Used here and from the reported players and cards in the Queue. */
export function BlockSheet({ player, onClose, onDone }: { player: { userId: string; name: string } | null; onClose: () => void; onDone: () => void }) {
  const [why, setWhy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setWhy(null); setNote(''); }, [player?.userId]);
  const reason = [why, note.trim()].filter(Boolean).join('. ');
  const block = async () => {
    if (!player || !reason) return;
    setBusy(true);
    const r = await adminBlockPlayer(player.userId, reason);
    setBusy(false);
    if (!r.ok) { toast(r.error ?? 'Could not block.', { tone: 'warn' }); return; }
    toast(`${player.name} is blocked`, { tone: 'ok' });
    onClose(); onDone();
  };
  return (
    <Sheet open={!!player} onClose={onClose} title={player ? `Block ${player.name}?` : undefined}>
      <p className="text-base text-muted">They are signed out, cannot sign in again, and their cards are hidden. Pick why. They see this.</p>
      <div className="mt-4 flex flex-wrap gap-2">{BLOCK_REASONS.map((r) => <Chip key={r} selected={why === r} onClick={() => setWhy(why === r ? null : r)}>{r}</Chip>)}</div>
      <div className="mt-4"><TextField label={why ? 'Add a note (optional)' : 'Or write your own reason'} value={note} maxLength={120} counter onChange={(e) => setNote(e.target.value)} /></div>
      <div className="mt-5 space-y-3 pb-2">
        <Button size="lg" full variant="danger" disabled={busy || !reason} onClick={() => void block()}>{reason ? 'Block player' : 'Pick a reason first'}</Button>
        <Button full variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </Sheet>
  );
}

const DAY = new Intl.DateTimeFormat('en-PH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Manila' });
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function Players() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<AdminPlayer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [block, setBlock] = useState<{ userId: string; name: string } | null>(null);
  const [free, setFree] = useState<AdminPlayer | null>(null);
  const search = useCallback(async (text: string) => {
    const r = await adminFindPlayers(text);
    if (r.ok) { setItems(r.data ?? []); setError(null); } else setError(r.error ?? 'Could not load the players.');
  }, []);
  useEffect(() => { void search(''); }, [search]);
  const unblock = async (p: AdminPlayer) => {
    const r = await adminUnblockPlayer(p.userId);
    if (!r.ok) { toast(r.error ?? 'Could not unblock.', { tone: 'warn' }); return; }
    toast(`${p.name ?? p.email} can sign in again`, { tone: 'ok' });
    void search(q);
  };
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); void search(q); }}>
        <TextField label="Find a player" placeholder="Nickname, email or code" autoCapitalize="none" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} />
        <Button className="mt-3" full variant="secondary" type="submit">Search</Button>
      </form>
      {error && <p role="alert" className="py-4 text-lg font-bold text-danger">{error}</p>}
      {!items && !error && <div className="mt-4"><SkeletonList /></div>}
      {items && items.length === 0 && <p className="py-6 text-lg text-muted">No players match.</p>}
      <ul className="mt-4 space-y-3">
        {(items ?? []).map((p) => (
          <li key={p.userId} className="rounded-2xl border-2 border-line/60 bg-panel p-4">
            <div className="flex items-center gap-3">
              <Avatar value={p.avatar} name={p.name ?? '?'} size={48} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-lg font-extrabold"><span className="min-w-0 truncate">{p.name ?? 'No nickname yet'}</span>{p.blockedAt && <Badge>Blocked</Badge>}{p.admin && <Badge tone="line">Admin</Badge>}</p>
                <p className="break-words text-sm text-muted">{p.email}, {p.code}</p>
              </div>
            </div>
            <p className="mt-2 text-base text-muted">Joined {DAY.format(new Date(p.createdAt))}. {count(p.coins, 'coin')}, {count(p.posts, 'post')}{p.reports > 0 ? `, ${count(p.reports, 'open report')}` : ''}.</p>
            {p.blockedAt && <p className="mt-1 text-base">Blocked {DAY.format(new Date(p.blockedAt))}: {p.reason}</p>}
            {!p.admin && (
              <div className="mt-3">
                {p.blockedAt
                  ? <Button variant="secondary" onClick={() => setFree(p)}>Unblock</Button>
                  : <Button variant="danger" onClick={() => setBlock({ userId: p.userId, name: p.name ?? p.email })}>Block player</Button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <BlockSheet player={block} onClose={() => setBlock(null)} onDone={() => void search(q)} />
      <ConfirmSheet open={!!free} title="Unblock this player?" body={free ? `${free.name ?? free.email} can sign in again and their cards come back.` : ''} confirmLabel="Unblock"
        onConfirm={() => { if (free) void unblock(free); }} onClose={() => setFree(null)} />
    </div>
  );
}
