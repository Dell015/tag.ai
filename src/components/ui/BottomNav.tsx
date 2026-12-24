'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { useAccountStore } from '@/stores/account-store';
import { Icon, type IconName } from './Icon';

export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Play', icon: 'play' },
  { href: '/cards', label: 'Cards', icon: 'users' },
  { href: '/stacks', label: 'Decks', icon: 'cards' },
  { href: '/shop', label: 'Shop', icon: 'bag' },
  { href: '/me', label: 'Me', icon: 'user' },
];

/** Shown only to admins, after Me. */
export const ADMIN_ITEM: { href: string; label: string; icon: IconName } = { href: '/me/admin', label: 'Admin', icon: 'sliders' };

/** The tabs this player sees: the five everyone has, plus Admin for admins. */
export function useNavItems() {
  const isAdmin = useAccountStore((a) => a.isAdmin);
  return isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
}

/** True on the top-level screens, where the tab bar lives. */
export const isTabPath = (path: string) => NAV_ITEMS.some((i) => i.href === path) || path === ADMIN_ITEM.href;

const IDLE_MS = 5000;

/**
 * Floating tab bar. After 5 seconds with no touch or scroll it slides to the left and shrinks to a
 * circle that shows the current tab; tap the circle (or touch the screen again after scrolling up) to open it.
 */
export function BottomNav() {
  const path = usePathname();
  const items = useNavItems();
  const [small, setSmall] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const arm = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setSmall(true), IDLE_MS); };
    let last = window.scrollY;
    const onScroll = () => { const y = window.scrollY; if (y - last > 24) { setSmall(true); last = y; } else if (last - y > 12) { setSmall(false); arm(); last = y; } };
    const onTouch = () => { if (!small) arm(); };
    arm();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerdown', onTouch, { passive: true });
    return () => { clearTimeout(timer.current); window.removeEventListener('scroll', onScroll); window.removeEventListener('pointerdown', onTouch); };
  }, [small, path]);

  // A new screen always opens the bar.
  useEffect(() => { setSmall(false); }, [path]);

  if (!isTabPath(path)) return null;
  const current = items.find((i) => i.href === path) ?? items[0];

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 w-full lg:hidden" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }}>
      {/* Same centred column as the page content, so the bar lines up with it on tablets. */}
      <div className="mx-auto w-full max-w-2xl px-4">
      {/* The bar and the circle are both always here and only fade and scale, so the page layout is never worked out again while scrolling (D115). */}
      <nav aria-label="Main" className="relative h-[68px]">
        <button aria-label={`${current.label}. Open menu`} onClick={() => setSmall(false)}
          className={cn('absolute bottom-0 left-0 flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-line bg-accent text-onaccent shadow-[0_6px_0_0_rgba(0,0,0,0.35)] transition-[transform,opacity,visibility] duration-200 ease-out will-change-transform',
            small ? 'pointer-events-auto delay-75' : 'invisible scale-[0.6] opacity-0')}>
          <Icon name={current.icon} size={26} />
        </button>
        <div className={cn('absolute inset-0 origin-left rounded-full border-2 border-line bg-panel px-1.5 shadow-[0_6px_0_0_rgba(0,0,0,0.35)] transition-[transform,opacity,visibility] duration-200 ease-out will-change-transform',
          small ? 'invisible scale-x-[0.2] opacity-0' : 'pointer-events-auto')}>
          <ul style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className="relative grid h-full items-center">
            <li aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center transition-transform duration-200 ease-out will-change-transform" style={{ width: `${100 / items.length}%`, transform: `translateX(${items.indexOf(current) * 100}%)` }}>
              <span className="h-[3.25rem] w-full max-w-[4.4rem] rounded-full bg-accent" />
            </li>
            {items.map((i) => {
              const active = path === i.href;
              return (
                <li key={i.href} className="flex justify-center">
                  <Link href={i.href} aria-label={i.label} aria-current={active ? 'page' : undefined}
                    className={cn('relative flex h-[3.25rem] w-full max-w-[4.4rem] items-center justify-center rounded-full transition-colors', active ? 'text-onaccent' : 'text-muted')}>
                    <Icon name={i.icon} size={24} className="relative" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
      </div>
    </div>
  );
}
