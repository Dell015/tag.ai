'use client';
import { motion } from 'framer-motion';
import { FitName, Icon } from '@/components/ui';
import { Avatar, avatarColor } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';

/** Full-screen colour of the next player. You can see who's next from across the table. Undo is here too, for a Next tapped by mistake. */
export function PassOverlay({ name, avatar, onReady, onUndo }: { name: string; avatar: string; onReady: () => void; onUndo?: () => void }) {
  const c = avatarColor(avatar, name);
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      style={{ background: c.bg, color: c.fg }}
      className="fixed inset-0 z-30"
    >
      <button onClick={onReady} className="flex h-full w-full flex-col justify-between px-6 text-left safe-top safe-bottom focus-visible:!outline-current focus-visible:!-outline-offset-8">
        <span className={cn('mt-6 text-2xl font-extrabold', onUndo && 'pr-28')}>Pass the phone to</span>
        <FitName name={name} max={7} min={1.2} fill className="display my-4 !leading-[0.85]" />
        <span className="mb-4 flex w-full items-center gap-4">
          <Avatar value={avatar} name={name} size={72} className="shrink-0 !bg-transparent border-4 border-current" />
          <span className="flex-1 rounded-xl border-4 border-current px-3 py-4 text-center text-xl font-extrabold">Tap when you have it</span>
        </span>
      </button>
      {onUndo && (
        <div className="pointer-events-none absolute right-6 top-0 safe-top">
          <button onClick={onUndo} className="pointer-events-auto mt-4 flex h-12 items-center gap-2 rounded-xl border-[3px] border-current px-3 text-lg font-extrabold focus-visible:!outline-current active:translate-y-px"><Icon name="undo" size={20} />Undo</button>
        </div>
      )}
    </motion.div>
  );
}
