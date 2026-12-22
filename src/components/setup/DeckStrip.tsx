'use client';
import type { ReactNode } from 'react';
import { DeckArt } from '@/components/ui/DeckArt';
import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';

/**
 * One deck on the pick decks page (D98): a strip in the deck's colour that slides out when picked.
 * `onUnlock` turns the card count into its own button for a deck the player has not unlocked.
 */
export function DeckStrip({ deck, name, on, tag, onToggle, onUnlock, inPile, still }: {
  /** Built-in deck id for colour and art. Leave it out for the player's own cards (a plain strip). */
  deck?: string; name: string; on: boolean; tag?: ReactNode; onToggle: () => void; onUnlock?: () => void;
  /** Under the Shuffle everything pile: only its edge shows, so it cannot be tapped or read out. */
  inPile?: boolean;
  /** Do not slide out when picked. */
  still?: boolean;
}) {
  const chip = 'flex items-center gap-1 rounded-full bg-[#181310] px-2.5 py-1 text-sm font-bold text-[#f5f0e8]';
  return (
    <div data-deck={deck} aria-hidden={inPile || undefined}
      className={cn('flex min-h-[3.75rem] items-stretch rounded-xl border-2 transition-transform duration-200 motion-reduce:transition-none',
        deck ? 'border-transparent bg-accent text-onaccent' : 'border-line bg-panel text-text', on && !still && !inPile && 'translate-x-3', inPile && 'pointer-events-none')}>
      <button disabled={inPile} role="checkbox" aria-checked={on} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2 pl-3 text-left">
        <span aria-hidden className="shrink-0">{deck ? <DeckArt id={deck} size={36} /> : <Icon name="cards" size={26} />}</span>
        <span className="sign min-w-0 flex-1 truncate text-[1.2rem] leading-tight">{name}</span>
        {tag && !onUnlock && <span className={cn(chip, 'shrink-0')}>{tag}</span>}
      </button>
      {onUnlock && (
        <button disabled={inPile} onClick={onUnlock} aria-label={`Unlock ${name}`} className="flex min-w-tap shrink-0 items-center pl-2"><span className={chip}><Icon name="lock" size={14} />{tag}</span></button>
      )}
      <button tabIndex={-1} aria-hidden onClick={onToggle} className="flex w-12 shrink-0 items-center justify-center">
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-full border-2', on ? 'border-[#181310] bg-[#181310] text-[#f5f0e8]' : 'border-current opacity-60')}>{on && <Icon name="check" size={16} />}</span>
      </button>
    </div>
  );
}
