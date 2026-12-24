'use client';
import { useEffect, useRef, type RefObject } from 'react';

/** Open sheets and full-screen tools, last one on top. All of them hear the keys, and only the top one may act (D100). */
const stack: symbol[] = [];
const CAN_FOCUS = ['a[href]', 'button:not([disabled])', 'input:not([disabled])', 'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]']
  .map((s) => `${s}:not([tabindex="-1"])`).join(',');

/**
 * Keyboard for anything that covers the page: focus moves in when it opens, Tab stays inside, Escape closes it, and
 * focus goes back to where it was. The panel itself needs tabIndex={-1}.
 */
export function useModal(panel: RefObject<HTMLElement | null>, open: boolean, onClose: () => void): void {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const me = Symbol('modal');
    stack.push(me);
    const t = window.setTimeout(() => panel.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || stack[stack.length - 1] !== me) return;
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(CAN_FOCUS)].filter((el) => el.getClientRects().length > 0);
      const now = document.activeElement;
      const inside = panel.current.contains(now) && now !== panel.current;
      const last = items[items.length - 1];
      if (items.length === 0) { e.preventDefault(); panel.current.focus(); }
      else if (e.shiftKey ? !inside || now === items[0] : !inside || now === last) { e.preventDefault(); (e.shiftKey ? last : items[0]).focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey); stack.splice(stack.indexOf(me), 1); before?.focus?.(); };
  }, [open, panel]);
}
