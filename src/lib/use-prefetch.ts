'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Loads the pages a screen leads to before anyone taps, so the tap opens them at once instead of waiting for the internet (D115).
 * The game pages have a code in the address, and Next.js does not load those ahead by itself.
 */
export function usePrefetch(...paths: (string | null | undefined | false)[]): void {
  const router = useRouter();
  const key = paths.filter(Boolean).join('|');
  useEffect(() => {
    if (!key) return;
    let gone = false;
    const load = (path: string) => { if (!gone) router.prefetch(path, { kind: 'full', onInvalidate: () => load(path) }); };
    key.split('|').forEach(load);
    return () => { gone = true; };
  }, [key, router]);
}
