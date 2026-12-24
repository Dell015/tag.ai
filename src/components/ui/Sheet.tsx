'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';

/** Open sheets, last one on top. Escape is heard by all of them, and only the top one may close (D100). */
const stack: symbol[] = [];

export function Sheet({ open, onClose, title, children, top, at = 'bottom', sticky, behind }: {
  open: boolean; onClose: () => void; title?: string; children: ReactNode;
  /** Drawn above other sheets and full-screen tools. */ top?: boolean;
  /** `top` hangs from the upper edge, for help that must stay in view while the phone opens its own window below. */ at?: 'bottom' | 'top';
  /** A tap beside the sheet does not close it. */ sticky?: boolean;
  /** Drawn on the dark part beside the sheet. */ behind?: ReactNode;
}) {
  const hangs = at === 'top';
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Keyboard: Escape closes the top sheet, focus moves into the sheet when it opens and back to where it was when it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const me = Symbol('sheet');
    stack.push(me);
    const t = window.setTimeout(() => panel.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && stack[stack.length - 1] === me) { e.preventDefault(); close.current(); } };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); stack.splice(stack.indexOf(me), 1); before?.focus?.(); };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 ${top ? 'z-[110]' : 'z-40'} flex ${hangs ? 'items-start' : 'items-end'} justify-center`}>
          <motion.button
            aria-label="Close" className={`absolute inset-0 ${hangs ? 'bg-black/90' : 'bg-black/75'}`} tabIndex={sticky ? -1 : undefined} aria-hidden={sticky || undefined}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={sticky ? undefined : onClose}
          />
          {behind}
          <motion.div
            ref={panel} tabIndex={-1}
            role="dialog" aria-modal="true" aria-label={title}
            className={`relative !outline-none w-full max-w-md border-line bg-panel px-5 ${hangs ? 'rounded-b-sheet border-b-2 pb-4 safe-top' : 'rounded-t-sheet border-t-2 pt-2 safe-bottom'}`}
            initial={{ y: hangs ? '-100%' : '100%' }} animate={{ y: 0 }} exit={{ y: hangs ? '-100%' : '100%' }}
            transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
          >
            {!hangs && <button aria-label="Close" onClick={onClose} className="mx-auto mb-2 block h-tap w-24">
              <span className="mx-auto block h-1.5 w-12 rounded-full bg-line" />
            </button>}
            {title && <h2 className="mb-3 text-4xl">{title}</h2>}
            <div className={`${hangs ? 'max-h-[84dvh]' : 'max-h-[70dvh] pb-2'} overflow-y-auto scrollbar-none`}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
