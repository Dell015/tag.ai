'use client';
import { useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/**
 * A player's name that never splits in the middle: it shrinks until its longest word fits, and breaks between words
 * only. `oneLine` keeps the whole name on one line. `fill` also keeps it inside the height of its box.
 * No transition on the text: Reduced motion gives everything a tiny one, and the size would be measured mid-change.
 * Sizes are in rem. A name that is still too wide at `min` is cut the normal way.
 */
export function FitName({ name, max, min = 0.85, oneLine, fill, className }: {
  name: string; max: number; min?: number; oneLine?: boolean; fill?: boolean; className?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const b = box.current, t = text.current;
    if (!b || !t) return;
    const fit = () => {
      if (!b.clientWidth) return;
      t.style.fontSize = `${max}rem`;
      t.style.width = oneLine ? 'max-content' : 'min-content';
      t.style.maxWidth = 'none';
      let size = Math.max(min, max * Math.min(1, (b.clientWidth / t.offsetWidth) * 0.98));
      t.style.width = t.style.maxWidth = '';
      t.style.fontSize = `${size}rem`;
      while (fill && size > min && t.offsetHeight > b.clientHeight) { size = Math.max(min, size * 0.92); t.style.fontSize = `${size}rem`; }
    };
    fit();
    // Letters measured before the font has loaded have the wrong width.
    let gone = false;
    void document.fonts?.ready.then(() => { if (!gone) fit(); });
    if (typeof ResizeObserver === 'undefined') return () => { gone = true; };
    // Only a new width (or height, with `fill`) matters. The box growing with its own text must not start this again.
    let was = `${b.clientWidth} ${fill && b.clientHeight}`;
    const o = new ResizeObserver(() => { const now = `${b.clientWidth} ${fill && b.clientHeight}`; if (now !== was) { was = now; fit(); } });
    o.observe(b);
    return () => { gone = true; o.disconnect(); };
  }, [name, max, min, oneLine, fill]);
  return (
    <span ref={box} className={cn('block w-full min-w-0', fill && 'flex min-h-0 flex-1 items-center', className)}>
      <span ref={text} className={cn('block max-w-full', oneLine ? 'truncate' : 'break-words')} style={{ fontSize: `${max}rem`, transitionProperty: 'none' }}>{name}</span>
    </span>
  );
}
