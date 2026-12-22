'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { INFO, type InfoKey } from '@/lib/copy/info';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

/**
 * A small "i" that opens the longer explanation in a sheet, so the screen itself can stay short (D100).
 * It is a button: put it beside another button, never inside one. The sheet is drawn at the end of the page,
 * because a card or a sheet that is moving would otherwise trap it.
 */
export function InfoTip({ k, className }: { k: InfoKey; className?: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [title, text] = INFO[k];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={title} aria-haspopup="dialog"
        className={cn('inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl opacity-75 active:bg-raised active:opacity-100', className)}>
        <Icon name="info" size={20} />
      </button>
      {mounted && createPortal(
        // Taps in here must not reach the card or row the button sits on: React passes events up through a portal.
        <div onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          <Sheet open={open} onClose={() => setOpen(false)} title={title} top>
            <p className="pb-4 text-lg text-muted">{text}</p>
          </Sheet>
        </div>,
        document.body,
      )}
    </>
  );
}
