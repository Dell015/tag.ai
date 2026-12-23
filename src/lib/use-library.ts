'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { libraryCards } from '@/lib/data/card-pool';
import { contentVersion, onContentChange } from '@/lib/data/remote-content';
import type { QueuedCard } from '@/lib/game/escalation-engine';

/** Every card this player could have. Screens that use it draw again when the cards arrive from the database (D102). */
export function useLibrary(adult = true): QueuedCard[] {
  const version = useSyncExternalStore(onContentChange, contentVersion, () => 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the version stands for the cards
  return useMemo(() => libraryCards(adult), [adult, version]);
}
