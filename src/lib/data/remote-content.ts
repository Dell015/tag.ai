import type { QueuedCard } from '@/lib/game/escalation-engine';

/**
 * Cards loaded from the database while signed in. Empty until loaded, and the app then uses the copies bundled
 * with it, so a play session never waits on the network.
 */
export interface Remote { cards: QueuedCard[] }
let remote: Remote | null = null;
let version = 0;
const listeners = new Set<() => void>();

export const getRemoteContent = (): Remote | null => remote;
export const setRemoteContent = (r: Remote | null): void => { if (r === remote) return; remote = r; version += 1; listeners.forEach((l) => l()); };
/** Goes up each time the cards change, so a screen can draw again (use-library.ts). */
export const contentVersion = (): number => version;
export const onContentChange = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
