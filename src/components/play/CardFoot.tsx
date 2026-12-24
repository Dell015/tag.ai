'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** The strip under the card's scrolling text. */
export const CardFootSlot = createContext<HTMLElement | null>(null);

/**
 * Puts the card's own button (flip, roll, start timer) under the text instead of inside it. Only the text
 * scrolls, so the button stays on screen on short phones and when a rule bar takes room.
 */
export function CardFoot({ children }: { children: ReactNode }) {
  const slot = useContext(CardFootSlot);
  return slot ? createPortal(children, slot) : null;
}
