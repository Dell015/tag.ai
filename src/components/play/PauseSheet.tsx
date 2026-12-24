'use client';
import { useEffect, useState } from 'react';
import { Avatar, Button, FitName, Icon, InfoTip, Sheet } from '@/components/ui';
import { MAX_PLAYERS, type Room } from '@/lib/data/rooms';
import { InviteCode } from '@/components/lobby/InviteCode';
import { ROOMS_ON } from '@/lib/features';
import { FOCUS_RULES, type FocusKind } from '@/lib/game/mid-game';

/** One row that opens the part under it. Closed on open, so the menu always fits one screen (D100). */
function Fold({ label, value, open, onToggle, children }: { label: string; value?: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border-2 border-line">
      <button onClick={onToggle} aria-expanded={open} className="flex min-h-[3.5rem] w-full items-center justify-between gap-3 px-5 text-lg font-extrabold">
        <span>{label}</span>
        <span className="flex items-center gap-2 text-muted">{value}<Icon name="chevron" size={20} className={open ? 'rotate-90' : undefined} /></span>
      </button>
      {open && <div className="border-t-2 border-line/60 px-4 pb-4">{children}</div>}
    </section>
  );
}

/** Pause menu (D100): Resume, Players, Tools and End game first. Next cards, Rules and Report card sit under More. */
export function PauseSheet({ open, onClose, room, players, onRemovePlayer, onEnd, onFocus, onAddPlayer, onMove, onTools, onReport, others = [], onPass, currentIndex = 0, newIds = [] }: {
  open: boolean; onClose: () => void; room: Room | null;
  players: { id: string; name: string; avatarUrl: string }[];
  onFocus: (k: FocusKind) => void;
  onAddPlayer: (name: string) => void; onMove: (id: string, dir: -1 | 1) => void;
  onTools: () => void; onReport: () => void;
  onRemovePlayer: (id: string) => void; onEnd: () => void;
  /** Online rooms: other accounts the game can be handed to. */
  others?: { id: string; name: string; avatarUrl: string }[];
  onPass?: (id: string) => void;
  /** Whose turn it is now (index in `players`), and who joined after the game began. */
  currentIndex?: number; newIds?: string[];
}) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [part, setPart] = useState<'players' | 'more' | null>(null);

  useEffect(() => { if (open) { setPart(null); setConfirmEnd(false); } }, [open]);
  useEffect(() => {
    if (count === null) return;
    if (count === 0) { setCount(null); onClose(); return; }
    const t = setTimeout(() => setCount(count - 1), 1000);
    return () => clearTimeout(t);
  }, [count, onClose]);

  const close = () => { setConfirmEnd(false); setCount(null); onClose(); };
  const toggle = (p: 'players' | 'more') => setPart((cur) => (cur === p ? null : p));

  return (
    <Sheet open={open} onClose={close} title="Paused">
      <div className="space-y-3">
      {count !== null ? (
        <button onClick={() => setCount(null)} className="flex h-64 w-full flex-col items-center justify-center rounded-card border-2 border-line" aria-live="polite">
          <span className="display text-[9rem] leading-none">{count}</span>
          <span className="text-lg text-muted">Tap to stay paused</span>
        </button>
      ) : (
        <Button size="lg" full onClick={() => setCount(3)}>Resume</Button>
      )}

      <Fold label="Players" value={String(players.length)} open={part === 'players'} onToggle={() => toggle('players')}>
      <ul>
        {players.map((p, i) => {
          const tag = i === currentIndex ? 'Plays now' : i === (currentIndex + 1) % players.length ? 'Plays next' : null;
          return (
          <li key={p.id} className={`flex items-center gap-2 border-b-2 border-line/60 py-2 ${i === currentIndex ? 'rounded-lg bg-accent/10' : ''}`}>
            {/* The seat number sits on the picture, so the name gets the room. */}
            <span className="relative mr-1 shrink-0">
              <Avatar value={p.avatarUrl} name={p.name} size={40} />
              <span className="sign absolute -bottom-1 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-line bg-panel px-0.5 text-[0.65rem]">{i + 1}</span>
            </span>
            <span className="min-w-0 flex-1">
              <FitName name={p.name} max={1.125} className="font-bold leading-tight" />
              <span className="flex gap-2 text-sm font-bold">{tag && <span className="text-accent">{tag}</span>}{newIds.includes(p.id) && <span className="text-ok">New</span>}</span>
            </span>
            <button aria-label={`Move ${p.name} earlier`} disabled={i === 0} onClick={() => onMove(p.id, -1)} className="flex h-tap w-11 shrink-0 items-center justify-center text-muted disabled:opacity-25"><Icon name="chevron" size={20} className="-rotate-90" /></button>
            <button aria-label={`Move ${p.name} later`} disabled={i === players.length - 1} onClick={() => onMove(p.id, 1)} className="flex h-tap w-11 shrink-0 items-center justify-center text-muted disabled:opacity-25"><Icon name="chevron" size={20} className="rotate-90" /></button>
            {players.length > 2 && <button aria-label={`Remove ${p.name}`} onClick={() => onRemovePlayer(p.id)} className="flex h-tap w-11 shrink-0 items-center justify-center text-muted"><Icon name="close" size={20} /></button>}
          </li>
          );
        })}
      </ul>
      {players.length < MAX_PLAYERS && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onAddPlayer(name.trim()); setName(''); } }}>
          <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} placeholder="Player name" aria-label="Player name" className="h-tap min-w-0 flex-1 rounded-xl border-2 border-field bg-transparent px-4 text-lg focus:border-accent" />
          <Button type="submit" variant="secondary" disabled={!name.trim()}>Add</Button>
        </form>
      )}
      {ROOMS_ON && others.length > 0 && onPass && (
        <ul aria-label="Pass the game phone" className="mt-4">
          {others.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{p.name}</span>
              <Button variant="secondary" size="md" onClick={() => onPass(p.id)}>Pass</Button>
            </li>
          ))}
        </ul>
      )}
      {ROOMS_ON && room?.online && <div className="mt-4"><InviteCode code={room.code} size={104} /></div>}
      </Fold>

      {/* Asking first: Keep playing lands exactly where End game was, so a double tap cannot end the game. Both rows keep their size. */}
      {confirmEnd
        ? <Button key="end" variant="danger" size="lg" full onClick={onEnd}>End game</Button>
        : <Button key="tools" variant="secondary" size="lg" full onClick={onTools}>Open tools</Button>}
      <Button variant={confirmEnd ? 'secondary' : 'danger'} size="lg" full onClick={() => setConfirmEnd(!confirmEnd)}>{confirmEnd ? 'Keep playing' : 'End game'}</Button>

      <Fold label="More" open={part === 'more'} onToggle={() => toggle('more')}>
        <h3 className="mb-2 mt-4 text-2xl">Next cards</h3>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" className="!px-2" onClick={() => onFocus('deep')}>{FOCUS_RULES.deep.label}</Button>
          <Button variant="secondary" className="!px-2" onClick={() => onFocus('dares')}>{FOCUS_RULES.dares.label}</Button>
        </div>
        <div className="mt-4 flex items-center justify-between"><h3 className="text-2xl">Rules</h3><InfoTip k="skip" /></div>
        <ul className="space-y-1 text-base text-muted">
          <li>Skipping is free. Refusing costs what the card says.</li>
          {room?.config.nonDrinkingMode && <li>Non-drinking mode is on.</li>}
          {room?.config.customDrinkRules.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
        <Button variant="secondary" full className="mt-4" onClick={onReport}>Report card</Button>
      </Fold>
      </div>
    </Sheet>
  );
}
