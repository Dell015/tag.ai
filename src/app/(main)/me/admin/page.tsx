'use client';
import { refreshAccount } from '@/components/AuthSync';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Chip, ConfirmSheet, EmptyState, Screen, Sheet, TextField, toast } from '@/components/ui';
import { Select } from '@/components/ui/Select';
import { adminCodes, adminCreateCode, adminSetCodeActive, type AdminCode } from '@/lib/supabase/codes';
import { adminCardReports, adminDismissReports, adminPhotos, adminResolveCard, adminPlayerReports, adminRemovePhoto, type PhotoPlayer, type ReportedCard, type ReportedPlayer } from '@/lib/supabase/moderation';
import { Avatar } from '@/components/ui';
import { CardReview } from '@/components/admin/CardReview';
import { AuditLog } from '@/components/admin/AuditLog';
import { Stats } from '@/components/admin/Stats';
import { Errors } from '@/components/admin/Errors';
import { BlockSheet, Players } from '@/components/admin/Players';
import { Monthly } from '@/components/admin/Monthly';
import { useAccountStore } from '@/stores/account-store';
import { useHydrated } from '@/lib/hydration';
import { refreshContent } from '@/lib/content-sync';
import {
  adminAddWord, adminApprove, adminGiveCoins, adminSendMessage, adminReportedPosts, adminRestorePost, deletePost, type ReportedPost, adminPending, adminReject, adminRemoveWord, adminRetire, adminSearchCards, adminWords,
  adminPaymentRequests, adminCompletePayment, adminRejectPayment, receiptUrl, type AdminPaymentRequest,
  type AdminCard, type PendingSuggestion,
} from '@/lib/supabase/account';
import { KIND_META, type CardKind } from '@/lib/game/card-kinds';
import { DECLINE_REASONS, declineText } from '@/lib/data/decline-reasons';
import { DECK_BY_ID, type DeckId } from '@/lib/game/decks';
import type { CardCategory } from '@/types/game';

type Tab = 'review' | 'queue' | 'players' | 'monthly' | 'pay' | 'audit' | 'cards' | 'words' | 'coins' | 'codes' | 'photos' | 'mail' | 'stats' | 'errors';
const TABS: { id: Tab; label: string }[] = [{ id: 'review', label: 'Review cards' }, { id: 'queue', label: 'Queue' }, { id: 'players', label: 'Players' }, { id: 'monthly', label: 'Monthly deck' }, { id: 'pay', label: 'Payments' }, { id: 'stats', label: 'Stats' }, { id: 'errors', label: 'Errors' }, { id: 'audit', label: 'Audit log' }, { id: 'cards', label: 'Cards' }, { id: 'words', label: 'Words' }, { id: 'coins', label: 'Coins' }, { id: 'codes', label: 'Codes' }, { id: 'photos', label: 'Photos' }, { id: 'mail', label: 'Mail' }];

const CATEGORIES: { id: CardCategory; label: string }[] = [
  { id: 'hot_takes', label: 'Hot takes' }, { id: 'hypotheticals', label: 'Hypotheticals' }, { id: 'memories', label: 'Memories' },
  { id: 'confessions', label: 'Confessions' }, { id: 'relationships', label: 'Relationships' }, { id: 'roasts', label: 'Roasts' },
  { id: 'controversial', label: 'Controversial' }, { id: 'deep_philosophical', label: 'Deep' }, { id: 'dares', label: 'Dares' },
];
const deckName = (id: string | null) => (id && DECK_BY_ID[id as DeckId]?.name) || 'No deck';
const kindLabel = (k: string) => KIND_META[k as CardKind]?.label ?? k;

function ReportedPlayers() {
  const [items, setItems] = useState<ReportedPlayer[] | null>(null);
  const [ask, setAsk] = useState<ReportedPlayer | null>(null);
  const [block, setBlock] = useState<ReportedPlayer | null>(null);
  const load = useCallback(async () => { const r = await adminPlayerReports(); setItems(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!items || items.length === 0) return null;
  const done = async (r: { ok: boolean; error?: string }, msg: string) => {
    if (!r.ok) { toast(r.error ?? 'Failed.', { tone: 'warn' }); return; }
    toast(msg, { tone: 'ok' }); void load();
  };
  return (
    <section aria-label="Reported players" className="mb-6">
      <h2 className="mb-2 text-2xl">Reported players</h2>
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.userId} className="rounded-2xl border-2 border-line/60 bg-panel p-4">
            <div className="flex items-center gap-3">
              <Avatar value={p.avatar} name={p.name} size={56} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold">{p.name} <span className="text-sm font-bold text-muted">{p.code}</span></p>
                <p className="text-sm text-muted">{p.reports} {p.reports === 1 ? 'report' : 'reports'}{p.photoReported ? ', photo reported' : ''}</p>
              </div>
            </div>
            {p.reasons.length > 0 && <p className="mt-2 text-base">{p.reasons.join(', ')}</p>}
            {p.postBody && <p className="mt-1 text-base text-muted">Card: {p.postBody}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {p.avatar.startsWith('p:') && <Button variant="danger" onClick={() => setAsk(p)}>Remove photo</Button>}
              <Button variant="danger" onClick={() => setBlock(p)}>Block player</Button>
              <Button variant="secondary" onClick={() => void adminDismissReports(p.userId).then((r) => done(r, 'Dismissed'))}>Dismiss</Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmSheet open={!!ask} title="Remove this photo?" body={ask ? `${ask.name} goes back to a colour and the file is deleted. They are not told.` : ''} confirmLabel="Remove photo" danger
        onConfirm={() => { if (ask) void adminRemovePhoto(ask.userId).then((r) => done(r, 'Photo removed')); }} onClose={() => setAsk(null)} />
      <BlockSheet player={block} onClose={() => setBlock(null)} onDone={() => void load()} />
    </section>
  );
}

function Photos() {
  const [items, setItems] = useState<PhotoPlayer[] | null>(null);
  const [ask, setAsk] = useState<PhotoPlayer | null>(null);
  const load = useCallback(async () => { const r = await adminPhotos(); setItems(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); }, [load]);
  const remove = async (p: PhotoPlayer) => {
    const r = await adminRemovePhoto(p.userId);
    if (!r.ok) { toast(r.error ?? 'Failed.', { tone: 'warn' }); return; }
    toast('Photo removed', { tone: 'ok' }); void load();
  };
  return (
    <div>
      <p className="text-base text-muted">Every player photo, newest first. Removing one puts the player back on a colour. They are not told.</p>
      {items && items.length === 0 && <p className="mt-4 text-base text-muted">No photos yet.</p>}
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
        {(items ?? []).map((p) => (
          <li key={p.userId} className="flex flex-col items-center gap-1.5">
            <Avatar value={p.avatar} name={p.name} size={88} />
            <p className="max-w-full truncate text-sm font-bold">{p.name}</p>
            <button onClick={() => setAsk(p)} className="h-tap px-2 text-sm font-extrabold text-danger">Remove</button>
          </li>
        ))}
      </ul>
      <ConfirmSheet open={!!ask} title="Remove this photo?" body={ask ? `${ask.name} goes back to a colour and the file is deleted. They are not told.` : ''} confirmLabel="Remove photo" danger
        onConfirm={() => { if (ask) void remove(ask); }} onClose={() => setAsk(null)} />
    </div>
  );
}

function ReportedCards() {
  const [items, setItems] = useState<ReportedCard[] | null>(null);
  const [ask, setAsk] = useState<ReportedCard | null>(null);
  const load = useCallback(async () => { const r = await adminCardReports(); setItems(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!items || items.length === 0) return null;
  const act = async (c: ReportedCard, retire: boolean) => {
    const r = await adminResolveCard(c.cardId, retire);
    if (!r.ok) { toast(r.error ?? 'Failed.', { tone: 'warn' }); return; }
    toast(retire ? 'Card taken out' : 'Dismissed', { tone: 'ok' }); void load();
    if (retire) void refreshContent(true);
  };
  return (
    <section aria-label="Reported game cards" className="mb-6">
      <h2 className="mb-2 text-2xl">Reported game cards</h2>
      <ul className="space-y-3">
        {items.map((c) => (
          <li key={c.cardId} className="rounded-2xl border-2 border-line/60 bg-panel p-4">
            <p className="text-lg font-bold leading-snug">{c.text || 'Wild card'}</p>
            <p className="mt-1 text-sm text-muted">{c.cardId}, {c.reports} {c.reports === 1 ? 'report' : 'reports'}{c.live ? '' : ', not in the game'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.live && <Button variant="danger" onClick={() => setAsk(c)}>Take out</Button>}
              <Button variant="secondary" onClick={() => void act(c, false)}>Dismiss</Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmSheet open={!!ask} title="Take this card out?" body="It leaves every deck. You can put it back in Admin, Cards." confirmLabel="Take out" danger
        onConfirm={() => { if (ask) void act(ask, true); }} onClose={() => setAsk(null)} />
    </section>
  );
}

function ReportedPosts() {
  const [items, setItems] = useState<ReportedPost[] | null>(null);
  const [block, setBlock] = useState<{ userId: string; name: string } | null>(null);
  const load = useCallback(async () => { const r = await adminReportedPosts(); setItems(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!items || items.length === 0) return null;
  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    const r = await fn();
    if (!r.ok) { toast(r.error ?? 'Failed.', { tone: 'warn' }); return; }
    toast(done, { tone: 'ok' }); void load();
  };
  return (
    <section aria-label="Reported cards" className="mb-6">
      <h2 className="mb-2 text-2xl">Reported cards</h2>
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="rounded-2xl border-2 border-line/60 bg-panel p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-muted">{p.authorName}, {p.kind}, {p.deckId}<Badge tone={p.hidden ? 'accent' : 'line'}>{p.hidden ? 'Hidden' : `${p.reports} report`}</Badge></p>
            <p className="mt-2 text-lg">{p.body}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => void act(() => adminRestorePost(p.id), 'Restored')}>Restore</Button>
              <Button variant="danger" onClick={() => void act(() => deletePost(p.id), 'Deleted')}>Delete</Button>
              {p.authorId && <Button variant="danger" onClick={() => setBlock({ userId: p.authorId as string, name: p.authorName })}>Block player</Button>}
            </div>
          </li>
        ))}
      </ul>
      <BlockSheet player={block} onClose={() => setBlock(null)} onDone={() => void load()} />
    </section>
  );
}

function Queue() {
  const [items, setItems] = useState<PendingSuggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [intensity, setIntensity] = useState<number | undefined>();
  const [category, setCategory] = useState<CardCategory | undefined>();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await adminPending();
    if (r.ok) { setItems(r.data ?? []); setError(null); } else setError(r.error ?? 'Could not load.');
  }, []);
  useEffect(() => { void load(); }, [load]);

  const pick = (id: string) => { setOpen(open === id ? null : id); setIntensity(undefined); setCategory(undefined); setReason(''); };
  const approve = async (s: PendingSuggestion) => {
    setBusy(true);
    const r = await adminApprove(s.id, intensity, category);
    setBusy(false);
    if (!r.ok) { toast(r.error ?? 'Could not approve.', { tone: 'warn' }); return; }
    toast('Approved. It is now a card.', { tone: 'ok' });
    setOpen(null); void load(); void refreshContent(true);
  };
  const reject = async (s: PendingSuggestion) => {
    setBusy(true);
    const r = await adminReject(s.id, reason);
    setBusy(false);
    if (!r.ok) { toast(r.error ?? 'Could not reject.', { tone: 'warn' }); return; }
    toast('Rejected.', { tone: 'ok' });
    setOpen(null); void load();
  };

  if (error) return <p className="py-6 text-lg font-bold text-danger">{error}</p>;
  if (!items) return <p className="py-6 text-lg text-muted">Loading...</p>;
  if (items.length === 0) return <EmptyState title="Nothing waiting" body="New suggestions from players show up here." />;
  return (
    <ul>
      {items.map((s) => (
        <li key={s.id} className="border-b-2 border-line/60 py-4">
          <button onClick={() => pick(s.id)} className="w-full text-left" aria-expanded={open === s.id}>
            <p className="text-lg">{s.text}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-base text-muted">
              <Badge tone="line">{kindLabel(s.kind)}</Badge><Badge tone="line">{deckName(s.deckId)}</Badge><span>by {s.authorName}</span>
            </p>
          </button>
          {open === s.id && (
            <div className="mt-4">
              <p className="mb-1.5 text-base font-bold text-muted">Intensity (leave empty to use the deck default)</p>
              <div className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <Chip key={n} selected={intensity === n} onClick={() => setIntensity(intensity === n ? undefined : n)}>{n}</Chip>)}</div>
              <p className="mb-1.5 mt-4 text-base font-bold text-muted">Category (leave empty for the default)</p>
              <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <Chip key={c.id} selected={category === c.id} onClick={() => setCategory(category === c.id ? undefined : c.id)}>{c.label}</Chip>)}</div>
              <Button size="lg" full className="mt-4" disabled={busy} onClick={() => approve(s)}>Approve and make it a card</Button>
              <div className="mt-4"><TextField label="Reason for rejecting (optional)" value={reason} maxLength={200} counter onChange={(e) => setReason(e.target.value)} /></div>
              <Button full variant="secondary" className="mt-3" disabled={busy} onClick={() => reject(s)}>Reject</Button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Cards() {
  const [q, setQ] = useState('');
  const [cards, setCards] = useState<AdminCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<AdminCard | null>(null);

  const search = useCallback(async (text: string) => {
    const r = await adminSearchCards(text);
    if (r.ok) { setCards(r.data ?? []); setError(null); } else setError(r.error ?? 'Could not load.');
  }, []);
  useEffect(() => { void search(''); }, [search]);

  const retire = async (c: AdminCard) => {
    const r = await adminRetire([c.id]);
    if (!r.ok) { toast(r.error ?? 'Could not retire.', { tone: 'warn' }); return; }
    toast('Card retired. It leaves games on the next load.', { tone: 'ok' });
    void search(q); void refreshContent(true);
  };

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); void search(q); }}>
        <TextField label="Find a card" placeholder="Words from the card" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button className="mt-3" full variant="secondary" type="submit">Search</Button>
      </form>
      {error && <p className="py-4 text-lg font-bold text-danger">{error}</p>}
      {cards && cards.length === 0 && <p className="py-6 text-lg text-muted">No cards match.</p>}
      <ul className="mt-2">
        {(cards ?? []).map((c) => (
          <li key={c.id} className="border-b-2 border-line/60 py-4">
            <p className={c.status === 'retired' ? 'text-lg text-muted line-through' : 'text-lg'}>{c.text}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-base text-muted">
              <Badge tone="line">{kindLabel(c.kind)}</Badge>{c.adult && <Badge>18+</Badge>}<span>{c.id}</span>
              {c.status === 'retired' ? <Badge tone="line">Retired</Badge> : <button onClick={() => setAsk(c)} className="ml-auto font-bold text-danger">Retire</button>}
            </p>
          </li>
        ))}
      </ul>
      <ConfirmSheet open={!!ask} title="Retire this card?" body={ask?.text} confirmLabel="Retire card" danger onConfirm={() => ask && void retire(ask)} onClose={() => setAsk(null)} />
    </div>
  );
}

function Mail() {
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [gift, setGift] = useState('');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const g = gift ? Number(gift) : 0;
  const everyone = email.trim() === '';
  const emailOk = everyone || /^\S+@\S+\.\S+$/.test(email.trim());
  const valid = emailOk && title.trim().length >= 1 && g >= 0 && g <= 10000;
  const send = async () => {
    setBusy(true);
    const r = await adminSendMessage(email, title, body, g);
    setBusy(false);
    setAsk(false);
    if (!r.ok) { toast(r.error ?? 'Could not send.', { tone: 'warn' }); return; }
    toast(r.data === 1 ? 'Sent to 1 player.' : `Sent to ${r.data} players.`, { tone: 'ok' });
    setTitle(''); setBody(''); setGift('');
  };
  return (
    <div>
      <p className="text-base text-muted">Players read it in Me, then Inbox. Leave the email empty to send to everyone. A gift is claimed by the player, once.</p>
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) setAsk(true); }}>
        <TextField label="To (email, empty for everyone)" type="email" inputMode="email" autoCapitalize="none" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Title" value={title} maxLength={60} counter onChange={(e) => setTitle(e.target.value)} />
        <TextField label="Message (optional)" value={body} maxLength={500} counter onChange={(e) => setBody(e.target.value)} />
        <TextField label="Coin gift (optional, up to 10000)" inputMode="numeric" value={gift} maxLength={5} onChange={(e) => setGift(e.target.value.replace(/\D/g, ''))} error={g > 10000 ? 'The most is 10000 coins.' : null} />
        <Button full type="submit" disabled={!valid || busy}>Send</Button>
      </form>
      <ConfirmSheet open={ask} title={everyone ? 'Send to everyone?' : 'Send this message?'} body={`${everyone ? 'Every player' : email.trim()} gets "${title.trim()}"${g ? ` with a ${g} coin gift` : ''}. It cannot be taken back.`} confirmLabel="Send" onConfirm={() => void send()} onClose={() => setAsk(false)} />
    </div>
  );
}

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** QR payments waiting to be checked. Done credits the coins once and sends the player a message. */
function Payments() {
  const [rows, setRows] = useState<AdminPaymentRequest[] | null>(null);
  const [ask, setAsk] = useState<AdminPaymentRequest | null>(null);
  const [busy, setBusy] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const openReceipt = async (path: string) => { const u = await receiptUrl(path); if (u) setShot(u); else toast('Could not open the receipt.', { tone: 'warn' }); };
  const load = useCallback(async () => { const r = await adminPaymentRequests(); setRows(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); const t = setInterval(() => void load(), 20000); return () => clearInterval(t); }, [load]);
  const done = async (r: AdminPaymentRequest) => {
    setBusy(true);
    const res = await adminCompletePayment(r.id);
    setBusy(false); setAsk(null);
    if (!res.ok) { toast(res.error ?? 'Could not add the coins.', { tone: 'warn' }); void load(); return; }
    toast(`Added ${r.coins} coins for ${r.username ?? r.email}`, { tone: 'ok' });
    void load(); void refreshAccount();
  };
  // Declining asks why (D97): the buyer gets the reason and what to do next, in their inbox and the Shop.
  const [declining, setDeclining] = useState<AdminPaymentRequest | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const reject = async () => {
    if (!declining) return;
    const text = declineText(why, note);
    if (!text) return;
    setBusy(true);
    const res = await adminRejectPayment(declining.id, text);
    setBusy(false);
    if (!res.ok) { toast(res.error ?? 'Could not decline.', { tone: 'warn' }); return; }
    toast(`Declined ${declining.ref}. ${declining.username ?? 'The buyer'} got the reason.`, { tone: 'ok' });
    setDeclining(null); setWhy(null); setNote('');
    void load();
  };
  if (!rows) return <p className="text-base text-muted">Loading.</p>;
  const pending = rows.filter((r) => r.status === 'pending' && r.via !== 'paymongo');
  // Pages opened at PayMongo and not paid. They confirm themselves; adding coins by hand is only for when that failed.
  const online = rows.filter((r) => r.status === 'pending' && r.via === 'paymongo');
  const handled = rows.filter((r) => r.status !== 'pending');
  return (
    <div>
      <p className="text-base text-muted">Match the code with the payment in your GCash or bank app, then tap Done. Pending: {pending.length}, of which {pending.filter((r) => r.claimed_at || r.receipt_path).length} say they paid (shown first).</p>
      {pending.length === 0 ? <EmptyState title="No payments waiting" body="New requests show up here by themselves." /> : (
        <ul className="mt-3 space-y-3">
          {pending.map((r) => (
            <li key={r.id} className="rounded-xl border-2 border-line p-3">
              <div className="flex items-center justify-between gap-2"><p className="display text-3xl">{r.ref}</p>{r.claimed_at || r.receipt_path ? <Badge tone="ok">Says paid {ago(r.claimed_at ?? r.created_at)}</Badge> : <Badge tone="line">Not paid yet</Badge>}</div>
              <p className="mt-1 text-lg font-bold">₱{r.price_php} for {r.coins} coins</p>
              <p className="text-base text-muted">{r.username ?? 'No name'}, {r.email}, {ago(r.created_at)}</p>
              {r.receipt_path && <button className="mt-2 text-base font-bold underline" onClick={() => void openReceipt(r.receipt_path as string)}>View receipt</button>}
              <div className="mt-3 flex gap-2">
                <Button className="flex-1" disabled={busy} onClick={() => setAsk(r)}>Done, add coins</Button>
                <Button variant="secondary" onClick={() => { setDeclining(r); setWhy(null); setNote(''); }}>Decline</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {online.length > 0 && (
        <details className="mt-6 rounded-xl border-2 border-line p-3">
          <summary className="cursor-pointer text-lg font-extrabold">Started online, not paid: {online.length}</summary>
          <p className="mt-2 text-base text-muted">PayMongo confirms these by itself. Add coins by hand only if PayMongo shows the payment as paid.</p>
          <ul className="mt-2 divide-y divide-line/60">
            {online.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2 text-base"><span><b>{r.ref}</b>, ₱{r.price_php}, {r.username ?? r.email}, {ago(r.created_at)}</span><button className="min-h-tap shrink-0 font-bold underline" onClick={() => setAsk(r)}>Add coins</button></li>)}
          </ul>
        </details>
      )}
      {handled.length > 0 && (
        <>
          <h3 className="mt-6 text-xl font-extrabold">Last 7 days</h3>
          <ul className="mt-2 divide-y divide-line/60">
            {handled.map((r) => <li key={r.id} className="py-2 text-base"><b>{r.ref}</b> {r.status === 'rejected' ? 'declined' : r.status}{r.via === 'paymongo' ? ' online' : ''}, ₱{r.price_php}, {r.username ?? r.email}, {ago(r.created_at)}{r.reject_reason && <span className="block text-sm text-muted">{r.reject_reason}</span>}</li>)}
          </ul>
        </>
      )}
      {shot && (
        <button aria-label="Close receipt" onClick={() => setShot(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shot} alt="Payment receipt" className="max-h-full max-w-full rounded-xl bg-white object-contain" />
        </button>
      )}
      <ConfirmSheet open={!!ask} title={ask ? `Add ${ask.coins} coins?` : ''} body={ask ? `${ask.username ?? ask.email} paid ₱${ask.price_php} with code ${ask.ref}? Only tap this once the money is in your account.` : ''} confirmLabel="Add coins" onConfirm={() => { if (ask) void done(ask); }} onClose={() => setAsk(null)} />
      <Sheet open={!!declining} onClose={() => setDeclining(null)} title={declining ? `Decline ${declining.ref}?` : undefined}>
        {declining && (
          <>
            <p className="text-base text-muted">₱{declining.price_php} for {declining.coins} coins, {declining.username ?? declining.email}. Pick why. They get it in their inbox and the Shop, with what to do next.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {DECLINE_REASONS.map((d) => <Chip key={d.id} selected={why === d.id} onClick={() => setWhy(why === d.id ? null : d.id)}>{d.label}</Chip>)}
            </div>
            {why && <p className="mt-3 rounded-xl border-2 border-line p-3 text-base">{DECLINE_REASONS.find((d) => d.id === why)?.text}</p>}
            <div className="mt-4"><TextField label={why ? 'Add a note (optional)' : 'Or write your own reason'} value={note} maxLength={160} counter onChange={(e) => setNote(e.target.value)} /></div>
            <div className="mt-5 space-y-3 pb-2">
              <Button size="lg" full variant="danger" disabled={busy || (!why && !note.trim())} onClick={() => void reject()}>{!why && !note.trim() ? 'Pick a reason first' : 'Decline and tell them'}</Button>
              <Button full variant="secondary" onClick={() => setDeclining(null)}>Keep it waiting</Button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}

function Coins() {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = Number(amount);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim()) && Number.isInteger(n) && n >= 1 && n <= 10000;
  const tooMany = Number.isFinite(n) && n > 10000;
  const give = async () => {
    setBusy(true);
    const r = await adminGiveCoins(email.trim(), n, note.trim());
    setBusy(false);
    setAsk(false);
    if (!r.ok) { toast(r.error ?? 'Could not give coins.', { tone: 'warn' }); return; }
    toast(`Gave ${n} coins to ${email.trim()}. They now have ${r.data}.`, { tone: 'ok' });
    void refreshAccount();
    setAmount(''); setNote('');
  };
  return (
    <div>
      <p className="text-base text-muted">Use the email the player signed in with. The coins show in their wallet history.</p>
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) setAsk(true); }}>
        <TextField label="Player email" type="email" inputMode="email" autoCapitalize="none" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Coins" inputMode="numeric" helper="Whole number, 1 to 10000." error={tooMany ? 'Most you can give at once is 10000.' : null} value={amount} maxLength={5} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
        <TextField label="Note (optional)" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
        <Button full type="submit" disabled={!valid || busy}>Give coins</Button>
      </form>
      <ConfirmSheet open={ask} title={`Give ${n} coins?`} body={`${email.trim()} will get ${n} coins. This cannot be taken back from here.`} confirmLabel="Give coins" onConfirm={() => void give()} onClose={() => setAsk(false)} />
    </div>
  );
}

function Codes() {
  const [items, setItems] = useState<AdminCode[] | null>(null);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [uses, setUses] = useState('');
  const [days, setDays] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await adminCodes(); setItems(r.ok ? r.data ?? [] : []); }, []);
  useEffect(() => { void load(); }, [load]);
  const v = Number(value);
  const valid = Number.isInteger(v) && v >= 1 && v <= 10000;
  const create = async () => {
    setBusy(true);
    const r = await adminCreateCode({ code: code.trim(), value: v, maxUses: uses ? Number(uses) : null, days: days ? Number(days) : null, note: note.trim() });
    setBusy(false);
    if (!r.ok) { toast(r.error ?? 'Could not create.', { tone: 'warn' }); return; }
    toast(`Code ${r.data} created`, { tone: 'ok' });
    setCode(''); setValue(''); setUses(''); setDays(''); setNote('');
    void load();
  };
  const toggle = async (c: AdminCode) => {
    const r = await adminSetCodeActive(c.code, !c.active);
    if (!r.ok) { toast(r.error ?? 'Failed.', { tone: 'warn' }); return; }
    void load();
  };
  return (
    <div>
      <p className="text-base text-muted">Voucher codes give coins. Leave the code empty to make a random one. Leave uses and days empty for no limit.</p>
      <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) void create(); }}>
        <TextField label="Code (optional)" autoCapitalize="characters" value={code} maxLength={24} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <TextField label="Coins" inputMode="numeric" value={value} maxLength={5} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Max uses" inputMode="numeric" value={uses} maxLength={5} onChange={(e) => setUses(e.target.value.replace(/\D/g, ''))} />
          <TextField label="Valid for (days)" inputMode="numeric" value={days} maxLength={4} onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} />
        </div>
        <TextField label="Note (optional)" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} />
        <Button full type="submit" disabled={!valid || busy}>Create code</Button>
      </form>
      <ul className="mt-6 space-y-2">
        {(items ?? []).map((c) => (
          <li key={c.code} className="flex items-center justify-between gap-3 rounded-2xl border-2 border-line/60 bg-panel p-3">
            <div className="min-w-0">
              <p className="text-lg font-extrabold tracking-wide">{c.code} <span className="text-base font-bold text-muted">{c.value} coins</span></p>
              <p className="text-sm text-muted">{c.used}{c.maxUses ? ` of ${c.maxUses}` : ''} used{c.expiresAt ? `, ends ${new Date(c.expiresAt).toLocaleDateString()}` : ''}{c.note ? `, ${c.note}` : ''}</p>
            </div>
            <Button variant={c.active ? 'secondary' : 'primary'} onClick={() => void toggle(c)}>{c.active ? 'Turn off' : 'Turn on'}</Button>
          </li>
        ))}
        {items && items.length === 0 && <li className="text-base text-muted">No codes yet.</li>}
      </ul>
    </div>
  );
}

function Words() {
  const [words, setWords] = useState<string[] | null>(null);
  const [word, setWord] = useState('');
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await adminWords();
    if (r.ok) { setWords(r.data ?? []); setError(null); } else setError(r.error ?? 'Could not load.');
  }, []);
  useEffect(() => { void load(); }, [load]);
  const add = async () => {
    if (word.trim().length < 2) return;
    const r = await adminAddWord(word);
    if (!r.ok) { toast(r.error ?? 'Could not add.', { tone: 'warn' }); return; }
    setWord(''); void load();
  };
  const remove = async (w: string) => {
    const r = await adminRemoveWord(w);
    if (!r.ok) { toast(r.error ?? 'Could not remove.', { tone: 'warn' }); return; }
    void load();
  };
  return (
    <div>
      <p className="text-base text-muted">Suggestions that contain these words are refused when they are sent.</p>
      <form className="mt-3" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <TextField label="Add a word" value={word} maxLength={40} onChange={(e) => setWord(e.target.value)} />
        <Button className="mt-3" full type="submit" disabled={word.trim().length < 2}>Block this word</Button>
      </form>
      {error && <p className="py-4 text-lg font-bold text-danger">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {(words ?? []).map((w) => <Chip key={w} selected onClick={() => void remove(w)}>{w} ✕</Chip>)}
      </div>
      {words && words.length > 0 && <p className="mt-2 text-base text-muted">Tap a word to unblock it.</p>}
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const status = useAccountStore((a) => a.status);
  const isAdmin = useAccountStore((a) => a.isAdmin);
  const [tab, setTab] = useState<Tab>('review');

  useEffect(() => {
    if (hydrated && (status === 'signedOut' || status === 'off' || (status === 'signedIn' && !isAdmin))) router.replace('/me');
  }, [hydrated, status, isAdmin, router]);
  if (!hydrated || status !== 'signedIn' || !isAdmin) return null;

  return (
    <Screen title="Admin" back="/me">
      <p className="text-lg text-muted">Only admins see this screen. Changes go live for everyone.</p>
      <div className="mt-4">
        <Select label="Section" value={tab} onChange={(e) => setTab(e.target.value as Tab)} options={TABS} />
      </div>
      <div className="mt-4">{tab === 'review' ? <CardReview /> : tab === 'queue' ? <><ReportedPlayers /><ReportedCards />
      <ReportedPosts /><Queue /></> : tab === 'players' ? <Players /> : tab === 'monthly' ? <Monthly /> : tab === 'pay' ? <Payments /> : tab === 'audit' ? <AuditLog /> : tab === 'cards' ? <Cards /> : tab === 'coins' ? <Coins /> : tab === 'codes' ? <Codes /> : tab === 'photos' ? <Photos /> : tab === 'mail' ? <Mail /> : tab === 'stats' ? <Stats /> : tab === 'errors' ? <Errors /> : <Words />}</div>
    </Screen>
  );
}
