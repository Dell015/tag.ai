'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';

const GAP = 8;
/** How much of each strip shows below the one on top of it in the pile. */
const EDGE = 7;
const RIFFLE_MS = 1350;

/**
 * The deck strips. When `merged` turns on (Shuffle everything), every strip flies up behind the first one, the pile
 * riffles left and right twice, and settles as one stack with the deck colours showing at the edge (D99). Turning it
 * off deals the strips back out. Opening the page with it already on shows the settled pile. The Reduce motion
 * setting skips the movement (MotionProvider).
 */
export function DeckPile({ merged, strips }: { merged: boolean; strips: { key: string; node: ReactNode }[] }) {
  const first = useRef<HTMLLIElement>(null);
  const [h, setH] = useState(60);
  const [riffling, setRiffling] = useState(false);
  const was = useRef(merged);
  useLayoutEffect(() => {
    const measure = () => { if (first.current) setH(first.current.offsetHeight); };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  useEffect(() => {
    if (was.current === merged) return;
    was.current = merged;
    setRiffling(merged);
    if (!merged) return;
    const t = window.setTimeout(() => setRiffling(false), RIFFLE_MS);
    return () => window.clearTimeout(t);
  }, [merged]);

  const n = strips.length;
  return (
    <motion.ul className="relative" initial={false} animate={{ height: merged ? h + (n - 1) * EDGE : n * h + (n - 1) * GAP }}
      transition={{ duration: 0.35, ease: 'easeInOut', delay: merged && riffling ? 0.15 : 0 }}>
      {strips.map(({ key, node }, i) => {
        const out = i * (h + GAP);
        const pile = i * EDGE;
        const side = i % 2 ? 1 : -1;
        const target = !merged ? { y: out, x: 0, rotate: 0, scaleX: 1 }
          : !riffling ? { y: pile, x: 0, rotate: 0, scaleX: 1 - i * 0.012 }
          : {
            y: [out, pile, pile, pile, pile, pile, pile],
            x: [0, 0, side * 46, 0, side * -46, 0, 0],
            rotate: [0, 0, side * 4, 0, side * -4, 0, 0],
            scaleX: [1, 1, 0.9, 0.9, 0.9, 0.9, 1 - i * 0.012],
          };
        return (
          <motion.li key={key} ref={i === 0 ? first : undefined} className="absolute inset-x-0 top-0 will-change-transform" style={{ zIndex: n - i }}
            initial={false} animate={target}
            transition={riffling && merged ? { duration: 1.25, times: [0, 0.3, 0.45, 0.58, 0.73, 0.86, 1], ease: 'easeInOut' } : { duration: 0.35, ease: 'easeOut', delay: merged ? 0 : i * 0.03 }}>
            {node}
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
