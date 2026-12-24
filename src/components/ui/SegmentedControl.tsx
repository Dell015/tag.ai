'use client';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

/** Flat tab switcher. The active plate slides between segments; labels are always text. */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: {
  options: { id: T; label: string }[]; value: T; onChange: (id: T) => void; label: string;
}) {
  const at = options.findIndex((o) => o.id === value);
  const n = options.length;
  return (
    <div className="rounded-xl border-2 border-line p-1">
      <div role="tablist" aria-label={label} className="relative flex gap-1">
        {/* One plate that slides with transform only. The gaps are 0.25rem each. */}
        {at >= 0 && <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-accent transition-transform duration-200 ease-out will-change-transform"
          style={{ width: `calc((100% - ${(n - 1) * 0.25}rem) / ${n})`, transform: `translateX(calc(${at * 100}% + ${at * 0.25}rem))` }} />}
        {options.map((o) => {
          const on = o.id === value;
          return (
            <button key={o.id} role="tab" aria-selected={on} onClick={() => { haptic('tap'); onChange(o.id); }}
              className={cn('relative h-12 min-w-0 flex-1 truncate rounded-lg px-1 text-[0.95rem] font-extrabold transition-colors', on ? 'text-onaccent' : 'text-muted')}>
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
