'use client';
import { DeckArt } from '@/components/ui/DeckArt';
import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';

/**
 * One deck on the pick decks page (D98): a strip in the deck's colour that slides out when picked.
 * The line under the name says what you can play now. `unlock` adds its own button, with the price, for the rest of the deck.
 */
export function DeckStrip({ deck, name, mood, on, note, onToggle, unlock, inPile, still }: {
  /** Built-in deck id for colour and art. Leave it out for the player's own cards (a plain strip). */
  deck?: string; name: string; /** What the deck is about, in a few words. */ mood?: string; on: boolean; note?: string; onToggle: () => void; unlock?: { price: number; onOpen: () => void };
  /** Under the Shuffle everything pile: only its edge shows, so it cannot be tapped or read out. */
  inPile?: boolean;
  /** Do not slide out when picked. */
  still?: boolean;
}) {
  return (
    <div data-deck={deck} aria-hidden={inPile || undefined}
      className={cn('flex items-stretch rounded-xl border-2 transition-transform duration-200 motion-reduce:transition-none',
        // One height for every deck: DeckPile measures the first strip and uses it for all of them.
        deck ? 'min-h-[4.6rem] border-transparent bg-accent text-onaccent' : 'min-h-[3.75rem] border-line bg-panel text-text', on && !still && !inPile && 'translate-x-3', inPile && 'pointer-events-none')}>
      <button disabled={inPile} role="checkbox" aria-checked={on} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pl-3 text-left">
        <span aria-hidden className="shrink-0">{deck ? <DeckArt id={deck} size={36} /> : <Icon name="cards" size={26} />}</span>
        <span className="min-w-0 flex-1">
          <span className="sign block truncate text-[1.2rem] leading-tight">{name}</span>
          {mood && <span className="block truncate text-sm font-bold leading-tight">{mood}</span>}
          {note && <span className="block truncate text-sm font-bold leading-tight">{note}</span>}
        </span>
      </button>
      {unlock && (
        <button disabled={inPile} onClick={unlock.onOpen} aria-label={`Unlock all ${name} cards for ${unlock.price} coins`} className="flex min-w-tap shrink-0 items-center pl-2">
          <span className="flex flex-col items-center rounded-lg bg-[#181310] px-2.5 py-1 text-sm font-bold leading-tight text-[#f5f0e8]">
            <span>Unlock all</span><span className="flex items-center gap-1"><Icon name="coin" size={14} />{unlock.price}</span>
          </span>
        </button>
      )}
      <button tabIndex={-1} aria-hidden onClick={onToggle} className="flex w-12 shrink-0 items-center justify-center">
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-full border-2', on ? 'border-[#181310] bg-[#181310] text-[#f5f0e8]' : 'border-current opacity-80')}>{on && <Icon name="check" size={16} />}</span>
      </button>
    </div>
  );
}
