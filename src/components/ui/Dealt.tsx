'use client';
import { DeckArt } from './DeckArt';

const INK = '#181310';
const CARDS = [
  { deck: 'life', fill: '#24BECD', rgb: '36 190 205', ink: INK, rot: -24, x: -104, y: 22 },
  { deck: 'deep', fill: '#7E58E0', rgb: '126 88 224', ink: '#fff', rot: -12, x: -52, y: 6 },
  { deck: 'barkada', fill: '#FFC72C', rgb: '255 199 44', ink: INK, rot: 0, x: 0, y: -4 },
  { deck: 'lovers', fill: '#FF82B2', rgb: '255 130 178', ink: INK, rot: 12, x: 52, y: 6 },
  { deck: 'spicy', fill: '#DC3023', rgb: '220 48 35', ink: '#fff', rot: 24, x: 104, y: 22 },
];

/**
 * Five printed cards dealt onto the home screen once: hazard stripes top and bottom, like the jeepney trim.
 * Spread out, the fan is about 432px wide, wider than its own box, so scale it to fit 432 and not 340.
 */
export function Dealt({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className} style={{ position: 'relative', flexShrink: 0, width: 340, height: 270 }}>
      {CARDS.map((c, i) => (
        <div key={i}
          style={{ transform: `translate(${c.x}px, ${c.y}px) rotate(${c.rot}deg)`, ['--d' as string]: `${60 + i * 70}ms`, position: 'absolute', left: 95, top: 6, width: 150, height: 214, background: c.fill, color: c.ink, borderRadius: 16, border: `3px solid ${INK}`, boxShadow: '0 5px 0 rgba(0,0,0,0.35)', overflow: 'hidden', ['--trim-a' as string]: c.rgb, ['--trim-b' as string]: '24 19 16' } as React.CSSProperties}
          className="home-deal flex flex-col justify-between">
          <span className="trim h-3 w-full" />
          <span className="sign px-3 text-[0.9rem]">TagAi</span>
          <DeckArt id={c.deck} size={104} className="self-center" />
          <span className="trim h-3 w-full" />
        </div>
      ))}
      <span style={{ transform: 'rotate(4deg)', ['--d' as string]: '600ms' }}
        className="home-tag absolute -right-1 top-0 rounded-lg bg-[#f4f1ec] px-3 py-1.5 text-sm font-extrabold text-[#181310] shadow-[0_4px_0_rgba(0,0,0,0.4)]">
        your table, your rules
      </span>
    </div>
  );
}
