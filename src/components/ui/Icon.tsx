import type { LucideProps } from 'lucide-react';
import {
  ArrowDown, ArrowUp, Bell, Check, ChevronLeft, ChevronRight, Copy, Dices, Download, Flame, Heart, Info, Layers, Lock, Minus, Pause,
  Camera, CircleAlert, Eye, EyeOff, Mail, MoreHorizontal, Pencil, Play, Plus, RefreshCw, ScanLine, Search, Share, ShoppingBag, SkipForward, SlidersHorizontal, Snowflake, Timer, Trash2, Undo2, User, Users, Wallet, Wine, X,
  createLucideIcon,
} from 'lucide-react';

/** One coin with a T on it. Lucide's own "coins" is two overlapping rings, which looks like a chain link when small (D100). */
const Coin = createLucideIcon('TagCoin', [['circle', { cx: '12', cy: '12', r: '10', key: 'edge' }], ['path', { d: 'M8 8.5h8', key: 'bar' }], ['path', { d: 'M12 8.5V16', key: 'stem' }]]);

const ICONS = {
  back: ChevronLeft, close: X, pause: Pause, trash: Trash2, skip: SkipForward, heart: Heart, check: Check, share: Share, plus: Plus,
  play: Play, cards: Layers, user: User, undo: Undo2, minus: Minus, flame: Flame, snow: Snowflake, bag: ShoppingBag, chevron: ChevronRight,
  search: Search, sliders: SlidersHorizontal, coin: Coin, shot: Wine, dice: Dices, edit: Pencil, lock: Lock, refresh: RefreshCw,
  timer: Timer, info: Info, copy: Copy, download: Download, users: Users, wallet: Wallet, camera: Camera, mail: Mail, more: MoreHorizontal, up: ArrowUp, down: ArrowDown, alert: CircleAlert, eye: Eye, eyeoff: EyeOff, bell: Bell, scan: ScanLine,
} as const;

export type IconName = keyof typeof ICONS;

/** Icons come from Lucide (open source, one consistent stroke). Decorative unless `label` is set. */
export function Icon({ name, size = 24, label, filled, ...rest }: { name: IconName; size?: number; label?: string; filled?: boolean } & Omit<LucideProps, 'name' | 'size'>) {
  const C = ICONS[name];
  return (
    <C width={size} height={size} strokeWidth={2.25} fill={filled ? 'currentColor' : 'none'}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest} />
  );
}
