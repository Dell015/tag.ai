'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Splash } from '@/components/ui';

/** The Topic deck is now part of the drinking game (D91): its topics are cards in the decks. Old links land on home. */
export default function TalkMoved() {
  const router = useRouter();
  useEffect(() => { router.replace('/'); }, [router]);
  return <Splash />;
}
