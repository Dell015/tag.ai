'use client';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CardFoot } from './CardFoot';
import { ToolStage, type ToolResult } from './ToolStage';
import { fillDrink, type CardKind, type CardTool } from '@/lib/game/card-kinds';
import { haptic } from '@/lib/haptics';

const LABEL: Record<string, [string, string]> = {
  dice: ['Roll the die', 'Roll again'], coin: ['Flip the coin', 'Flip again'], bottle: ['Spin the bottle', 'Spin again'],
  wheel: ['Spin the wheel', 'Spin again'], timer: ['Start timer', 'Restart timer'], vote: ['Vote on 3', 'Vote again'],
};
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Tools that give one answer per card. Bottle, timer and vote can be used again. */
const ONCE = new Set(['dice', 'coin', 'wheel']);

/**
 * The tool a card brings. On the card it is just a button and, afterwards, the result. The animation
 * itself plays on its own full screen (ToolStage), so nothing is squeezed into the card.
 */
export function CardToolView({ kind, tool, outcomes, prompt, nonDrinking, onResult, deck, players, ending }: {
  deck?: string; kind: CardKind; tool?: CardTool; outcomes?: string[]; prompt: string; nonDrinking: boolean; onResult?: (text: string) => void;
  players?: number; /** Vote: the word and line the countdown ends on. */ ending?: { word: string; line: string };
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<ToolResult | null>(null);
  // A die, coin or wheel has no button left after it lands, so the keyboard goes on from the result.
  const close = () => { setOpen(false); requestAnimationFrame(() => { if (document.activeElement === document.body) box.current?.focus({ preventScroll: true }); }); };
  if (kind === 'truth' || kind === 'dare' || kind === 'rule') return null;
  const [first, again] = LABEL[kind];
  // Both sides of a coin are on the card before the flip (D100). Skipped when the card text already says them.
  const sides = kind === 'coin' && !result && outcomes?.length === 2 && !/heads:/i.test(prompt) ? outcomes : null;
  return (
    <div ref={box} tabIndex={-1} onPointerDownCapture={(e) => e.stopPropagation()} className="mt-4 !outline-none">
      {result && (
        <motion.p initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          className="mb-3 flex items-center gap-3 rounded-xl border-[3px] border-current px-4 py-3 text-xl font-extrabold leading-tight" role="status">
          {result.label && <span className="display text-4xl leading-none">{result.label}</span>}
          <span>{result.text}</span>
        </motion.p>
      )}
      {sides && (
        <dl className="mb-3 grid grid-cols-2 gap-2">
          {sides.map((o, i) => (
            <div key={i} className="rounded-xl border-2 border-current px-3 py-2">
              <dt className="text-base font-extrabold">{i ? 'Tails' : 'Heads'}</dt>
              <dd className="mt-0.5 text-base font-bold leading-snug">{cap(fillDrink(o.replace(/^\s*(heads|tails)\s*:\s*/i, ''), nonDrinking))}</dd>
            </div>
          ))}
        </dl>
      )}
      {!(result && ONCE.has(kind)) && (
        <CardFoot><button onClick={() => { haptic('tap'); setOpen(true); }} className="mt-2 min-h-tap w-full rounded-xl bg-onaccent px-5 text-xl font-extrabold text-accent active:translate-y-px">{result ? again : first}</button></CardFoot>
      )}
      {open && (
        <ToolStage kind={kind} deck={deck} prompt={prompt} dice={tool?.dice ?? 1} outcomes={outcomes} labels={tool?.labels} seconds={tool?.seconds} nonDrinking={nonDrinking} players={players} endWord={ending?.word} endText={ending?.line}
          onResult={(r) => { setResult(r); onResult?.(r.text); }} onClose={close} />
      )}
    </div>
  );
}
