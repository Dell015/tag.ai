'use client';
import { fillDrink } from '@/lib/game/card-kinds';
import { useEffect } from 'react';
import { Button, toast } from '@/components/ui';
import { categoryLabel } from '@/components/library/common';
import { askAfterGame } from '@/lib/install';
import { renderShareImage, shareImage } from '@/lib/share-image';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import type { GameMode } from '@/types/game';

export function Recap({ mode, deckName, played, skipped, hearted, saved, nonDrinking, more = 0, onMore, onAgain, onHome }: {
  mode: GameMode; deckName: string; played: number; skipped: number; hearted: number; saved: QueuedCard[]; nonDrinking: boolean; /** Cards Keep going would add. 0 hides it. */ more?: number; onMore?: () => void; onAgain: () => void; onHome: () => void;
}) {
  useEffect(() => { try { window.localStorage.setItem('tagai-games-finished', '1'); } catch { /* ignore */ } }, []);
  const stats = [
    { v: String(played), l: 'cards played' },
    { v: String(skipped), l: 'skipped' },
    { v: String(hearted), l: 'liked' },
  ];
  const best = saved[saved.length - 1];
  // The best card has its own spot above, so the list only holds the others.
  const others = saved.slice(0, -1);

  const share = async () => {
    const blob = await renderShareImage({ mode, deckName, played, skipped, liked: hearted, nonDrinking, cardOfTheNight: best?.text });
    if (!blob) { toast('Could not make the image', {}); return; }
    const r = await shareImage(blob);
    if (r === 'downloaded') toast('Image saved', { tone: 'ok' });
  };

  return (
    <main data-mode={mode} className="flex min-h-dvh flex-col px-4 pb-6 safe-top safe-bottom">
      <div className="mt-6 rounded-card bg-accent p-6 text-onaccent">
        <p className="text-lg font-bold">{deckName}</p>
        <h1 className="mt-3 text-[5.5rem] leading-[0.85]">That&apos;s a wrap.</h1>
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-x-3">
        {stats.map((s) => (
          <div key={s.l} className="border-t-2 border-line pt-3">
            <dd className="display text-6xl">{s.v}</dd>
            <dt className="text-base text-muted">{s.l}</dt>
          </div>
        ))}
      </dl>
      {played > 0 && skipped === 0 && <p className="mt-6 text-xl font-bold">No skips tonight. Brave table.</p>}
      {best && (
        <section className="mt-6 border-t-2 border-line pt-4">
          <h2 className="text-2xl text-muted">Card of the night</h2>
          <p className="display mt-2 text-4xl" style={{ lineHeight: 1.05 }}>{fillDrink(best.text, nonDrinking)}</p>
          <p className="mt-1 text-base text-muted">{categoryLabel(best.category)}</p>
        </section>
      )}
      {others.length > 0 && (
        <section className="mt-6 border-t-2 border-line pt-4">
          <h2 className="text-2xl">Also liked</h2>
          <ul className="mt-2">{others.map((c) => <li key={c.id} className="border-b-2 border-line/60 py-2 text-lg">{fillDrink(c.text, nonDrinking)}</li>)}</ul>
        </section>
      )}

      <p className="mt-8 text-muted">Ingat! Get home safe.</p>
      <div className="mt-auto space-y-3 pt-8">
        {more > 0 && (
          <>
            <Button size="lg" full onClick={onMore}>Keep going</Button>
            <p className="pb-1 text-center text-base text-muted">{more} more {more === 1 ? 'card' : 'cards'} from the same decks.</p>
          </>
        )}
        <Button size="lg" full variant={more > 0 ? 'secondary' : undefined} onClick={onAgain}>Play again</Button>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={share}>Share recap</Button>
          <Button variant="secondary" onClick={() => { askAfterGame(); onHome(); }}>Go home</Button>
        </div>
      </div>
    </main>
  );
}
