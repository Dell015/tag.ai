'use client';
import { Button, Chip, toast } from '@/components/ui';
import { InviteCode } from '@/components/lobby/InviteCode';
import type { Room } from '@/lib/data/rooms';
import { DECK_BY_ID, type DeckId } from '@/lib/game/decks';
import { finishGame } from '@/lib/data/game-sync';

const LEVEL = ['', 'Chill', 'Warm', 'Spicy', 'Hot', 'Inferno'];

/** What a phone shows while another phone runs the game. The only way to take the game is the pause menu on the game phone. */
export function LiveView({ room, myId }: { room: Room; myId: string }) {
  const v = room.gameView;
  const runner = room.players.find((p) => p.userId === room.gamePhone);
  const isHost = room.hostId === myId;
  const deck = v?.card?.deck ? DECK_BY_ID[v.card.deck as DeckId] : undefined;
  const ended = v?.phase === 'end';
  const ahead = v?.ahead;

  return (
    <div data-mode={v?.mode} className="mt-2">
      <p className="text-base font-bold text-muted">{runner ? `${runner.displayName} is running the game` : 'The game is running'}</p>
      {v ? (
        <>
          <section data-deck={deck?.id} className="mt-3 rounded-card bg-accent p-5 text-onaccent">
            <p className="text-sm font-extrabold opacity-80">{ended ? 'Out of cards' : `${v.player}'s turn`}</p>
            <p className="display mt-2 min-h-[6rem] text-3xl leading-tight">
              {ended ? 'That was the last card.' : v.card ? v.card.text : 'Face down'}
            </p>
          </section>
          {v.rule && <p className="mt-3 rounded-lg bg-[rgb(190_222_58)] px-3 py-2 text-base font-extrabold text-[rgb(24_19_16)]">Rule on: {v.rule}</p>}

          {ahead && !ended && (
            <section className="mt-4 rounded-xl border-2 border-line p-3" aria-label="What is coming">
              <p className="text-base font-bold">Next {ahead.count} cards</p>
              <p className="mt-1 text-base text-muted">
                {ahead.low === ahead.high ? LEVEL[Math.round(ahead.low)] ?? 'Mixed' : `${LEVEL[Math.round(ahead.low)] ?? ''} to ${LEVEL[Math.round(ahead.high)] ?? ''}`}. {v.next ? `${v.next} is up after this.` : ''}
              </p>
              {ahead.decks.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {ahead.decks.map((d) => <Chip key={d} selected={false} onClick={() => undefined}>{DECK_BY_ID[d as DeckId]?.name ?? d}</Chip>)}
                </div>
              )}
            </section>
          )}
          <dl className="mt-4 text-center">
            <div className="rounded-xl border-2 border-line p-3"><dt className="text-sm text-muted">Card</dt><dd className="text-xl font-extrabold">{Math.min(v.played + 1, v.total)}/{v.total}</dd></div>
          </dl>
        </>
      ) : (
        <p className="mt-3 text-lg text-muted">Waiting for the first card.</p>
      )}

      <section className="mt-4 rounded-xl border-2 border-line p-4" aria-label="Invite someone">
        <p className="mb-3 text-lg font-bold">Someone new? They can join now.</p>
        <InviteCode code={room.code} size={96} />
      </section>

      {isHost && (
        <div className="mt-4">
          <Button full variant="secondary" onClick={() => void finishGame(room.code, ended ? 'lobby' : 'ended').then((r) => { if (!r.ok) toast(r.error, { tone: 'warn' }); })}>
            {ended ? 'Back to the lobby' : 'End the game for everyone'}
          </Button>
          <p className="mt-2 text-sm text-muted">Use this only if the game phone is lost or stuck.</p>
        </div>
      )}
    </div>
  );
}
