'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useDragControls, useMotionValue, useTransform } from 'framer-motion';
import type { QueuedCard } from '@/lib/game/escalation-engine';
import { WILD_CARD_DEFINITIONS, wildDescription } from '@/lib/game/wild-cards';
import { WildExtras, TimerChip, dareSeconds } from './WildExtras';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';
import { useSettingsStore } from '@/stores/settings-store';
import { useShopStore } from '@/stores/shop-store';
import { itemById } from '@/lib/data/shop-catalogue';
import { cardBack } from '@/lib/card-back';
import { CardFootSlot } from './CardFoot';
import { CardToolView } from './CardTools';
import { KIND_META, cardLabel, fillDrink, kindOf, penaltyFor, penaltyLine, voteEnding } from '@/lib/game/card-kinds';
import { Icon, InfoTip } from '@/components/ui';
import { deckOf } from '@/lib/game/decks';
import { DeckArt } from '@/components/ui/DeckArt';

const SWIPE = 110;

/** Card text scales down for long prompts. On short screens CardBody shrinks it further, down to 22px. */
const sizeFor = (n: number) => (n < 55 ? 3.4 : n < 100 ? 2.9 : n < 150 ? 2.2 : 1.8);

/** Scrolling body for long cards, with a cue when there is more below. The card's own button sits under it (CardFoot). */
function CardBody({ children, watch }: { children: React.ReactNode; watch: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [long, setLong] = useState(false);
  const [foot, setFoot] = useState<HTMLDivElement | null>(null);
  const check = () => { const el = ref.current; if (el) { setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 8); if (el.scrollHeight - el.clientHeight > 8) setLong(true); } };
  // Shrinks the words until the card fits, so a short screen seldom needs scrolling. It only gets smaller while the
  // card is up, so nothing grows back after a flip. Large text is a choice, so that keeps its size and scrolls.
  const normal = useSettingsStore((st) => st.textSize === 'normal');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let f = 1, gone = false;
    const fit = () => { while (!gone && normal && f > 0.6 && el.clientHeight && el.scrollHeight > el.clientHeight + 1) { f *= 0.96; el.style.setProperty('--fit', String(f)); } };
    el.style.removeProperty('--fit');
    fit();
    void document.fonts?.ready.then(fit);
    if (typeof ResizeObserver === 'undefined') return () => { gone = true; };
    const o = new ResizeObserver(fit); o.observe(el);
    return () => { gone = true; o.disconnect(); };
  }, [watch, normal]);
  // Looks again when the card's own tool adds a result, and when the phone turns.
  useEffect(() => {
    setLong(false); check();
    const el = ref.current?.firstElementChild;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(check); o.observe(el);
    return () => o.disconnect();
  }, [watch]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={ref} onScroll={check} tabIndex={long ? 0 : undefined} className="flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-none"><div className="my-auto py-2"><CardFootSlot.Provider value={foot}>{children}</CardFootSlot.Provider></div></div>
      {/* Its own line under the text, so it never covers a word. It keeps its place after scrolling, so nothing jumps. */}
      {long && <p aria-hidden className={cn('shrink-0 pt-1 text-center text-sm font-extrabold transition-opacity', !more && 'opacity-0')}>Scroll for more</p>}
      <div ref={setFoot} className="shrink-0" />
    </div>
  );
}

/**
 * A printed card. Face-down it wears its deck colour; tap to reveal and it turns into its kind's
 * colour (truth, dare, dice and so on). Swipe either way for the next card. The buttons underneath
 * do the same, always.
 */
export function PlayCard({ card, revealed, onReveal, onDone, onRule, nonDrinking, players = 0 }: {
  card: QueuedCard; revealed: boolean; onReveal: () => void; onDone: () => void;
  /** A rule card made its rule on the spot with a tool. */
  onRule: (text: string) => void; nonDrinking: boolean;
  /** How many people play, so a die never asks for more than that. */
  players?: number;
}) {
  const swipe = useSettingsStore((st) => st.swipe);
  const backId = useShopStore((st) => st.equipped.back);
  const back = cardBack(backId ? itemById(backId)?.value : undefined);
  const x = useMotionValue(0);
  const controls = useDragControls();
  const rotate = useTransform(x, [-200, 200], [-7, 7]);
  const doneOpacity = useTransform(x, [20, SWIPE], [0, 1]);
  const nextOpacity = useTransform(x, [-SWIPE, -20], [1, 0]);
  const wild = card.cardType === 'wild' && card.wildCardType ? WILD_CARD_DEFINITIONS[card.wildCardType] : null;
  const kind = kindOf(card);
  const meta = KIND_META[kind];
  const text = fillDrink(card.text, nonDrinking);
  const deckName = card.deckId ? deckOf(card.deckId)?.name : undefined;
  /** The deck sets the card colour. Cards without a deck (old saved games) keep their type colour. */
  const paint = card.deckId ? { 'data-deck': card.deckId } : { 'data-kind': kind };

  if (!revealed) {
    return (
      <motion.button key={`back-${card.id}`} {...paint} onClick={() => { haptic('tap'); onReveal(); }}
        initial={{ opacity: 0, x: 150, y: -50, rotate: 9 }} animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }} whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 210, damping: 22 }}
        style={{ ...back.style, '--trim-a': 'var(--on-accent)', '--trim-b': 'var(--accent)' } as React.CSSProperties}
        className={cn('relative flex h-full w-full flex-col justify-between overflow-hidden rounded-card p-6 text-left no-select', back.ink ? 'border-2 border-accent text-accent' : 'bg-accent text-onaccent')}>
        <span aria-hidden className="trim absolute inset-x-0 top-0 h-4" />
        <span aria-hidden className="trim absolute inset-x-0 bottom-0 h-4" />
        {card.deckId && <DeckArt id={card.deckId} size={150} className="pointer-events-none absolute right-5 top-1/2 -translate-y-[62%] -rotate-6 opacity-95" />}
        <span className="mt-5 flex flex-col items-start gap-2">
          <span className={cn('sign text-[1.9rem]', back.plate && 'rounded-lg bg-bg px-3 py-1 text-text')}>TagAi</span>
          {deckName && <span className="text-lg font-extrabold">{deckName}</span>}
        </span>
        <span className={cn('display mb-5 self-start text-[5.5rem] leading-[0.85]', back.plate && 'rounded-xl bg-bg px-4 py-2 text-text')}>Tap to<br />reveal</span>
      </motion.button>
    );
  }

  return (
    <motion.div
      key={card.id} {...(wild ? {} : paint)} initial={{ rotateY: -88, opacity: 0.4 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      style={{ x, rotate, touchAction: 'pan-y', transformPerspective: 1100 }} drag={swipe ? 'x' : false} dragControls={controls} dragListener={false} dragSnapToOrigin dragElastic={0.6}
      /* A swipe starts only on the card itself. Buttons and fields on the card get plain taps, so a finger that moves a little does not eat the tap. */
      onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('button, a, input, textarea, select, [role="switch"]')) controls.start(e); }}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE) { haptic('success'); onDone(); }
        else if (info.offset.x < -SWIPE) { haptic('success'); onDone(); }
      }}
      className={cn('relative flex h-full w-full flex-col overflow-hidden rounded-card no-select', wild ? 'wild-card bg-text text-bg' : 'bg-accent text-onaccent')}
    >
 <span aria-hidden className="pointer-events-none absolute inset-2.5 rounded-lg border-2 border-current opacity-20" />
      {wild && <div aria-hidden className="h-5 w-full shrink-0" style={{ background: 'repeating-linear-gradient(135deg, rgb(var(--accent)) 0 14px, rgb(var(--bg)) 14px 28px)' }} />}
      <motion.span style={{ opacity: doneOpacity }} className="sign pointer-events-none absolute right-5 top-8 rounded-lg border-4 border-current px-3 py-1 text-xl">Next</motion.span>
      <motion.span style={{ opacity: nextOpacity }} className="sign pointer-events-none absolute left-5 top-8 rounded-lg border-4 border-current px-3 py-1 text-xl">Next</motion.span>

      <div className="flex min-h-0 flex-1 flex-col p-6 [@media(max-height:700px)]:p-5">
        <div className="flex items-center justify-between text-base font-bold">
          {wild ? <span className="flex items-center"><span className="sign text-xl">Wild card</span><InfoTip k="wild" /></span> : <span className="flex min-w-0 flex-col"><span className="sign text-xl">{cardLabel(card)}</span><span className="mt-1 text-sm font-bold">{deckName ?? card.category.replace(/_/g, ' ')}{card.adult ? ', 18+' : ''}{card.by ? `, by ${card.by}` : ''}</span></span>}
        </div>
        {wild ? (
          <CardBody watch={card.id}>
            <h2 className="display text-[calc(4.2rem*var(--card-scale,1))] leading-[0.9] [@media(max-height:700px)]:text-[2.2rem]">{wild.title}</h2>
            <p className="mt-4 text-balance text-2xl font-bold leading-snug [@media(max-height:700px)]:mt-1 [@media(max-height:700px)]:text-xl [@media(max-height:700px)]:leading-tight">{wildDescription(card.wildCardType!, nonDrinking)}</p>
            <WildExtras key={card.id} type={card.wildCardType!} prompt={wildDescription(card.wildCardType!, nonDrinking)} nonDrinking={nonDrinking} players={players} />
          </CardBody>
        ) : (
          <CardBody watch={card.id}>
            <p className="display text-balance" style={{ lineHeight: 1.02, transitionProperty: 'none', fontSize: `max(22px, ${(meta.tool || card.tool?.via) ? Math.min(sizeFor(text.length), 2.6) : sizeFor(text.length)}rem * var(--card-scale, 1) * var(--fit, 1))` }}>{text}</p>
            {(meta.tool || card.tool?.via) && <CardToolView key={card.id} deck={card.deckId} kind={card.tool?.via ?? kind} tool={card.tool} outcomes={card.outcomes} prompt={text} players={players} ending={voteEnding(card)} nonDrinking={nonDrinking} onResult={kind === 'rule' ? (t) => onRule(t.replace(/^(Heads|Tails): /, '')) : undefined} />}
            {kind === 'rule' && <p className="mt-4 flex items-center text-lg font-extrabold">On until the next wild card.<InfoTip k="wild" /></p>}
            {kind === 'dare' && dareSeconds(text) && <TimerChip key={card.id} seconds={dareSeconds(text)!} />}
          </CardBody>
        )}
        <p className={cn('mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-base font-extrabold', wild ? 'bg-bg text-text' : 'bg-onaccent text-accent')}>
          {!nonDrinking && <Icon name="shot" size={22} className="shrink-0" />}
          <span>{penaltyLine(wild ? WILD_CARD_DEFINITIONS[card.wildCardType!].penalty ?? 2 : penaltyFor(card), nonDrinking, wild ? undefined : card)}</span>
        </p>
      </div>
    </motion.div>
  );
}
