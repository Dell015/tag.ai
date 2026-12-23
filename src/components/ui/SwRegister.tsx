'use client';
import { useEffect } from 'react';
import { BUILD } from '@/lib/build';

/** Registers the service worker that saves the app on the phone, so it opens and plays with no internet (public/sw.js). */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    // Saving the app downloads every screen once, so it waits until the page itself has finished loading.
    const go = () => { navigator.serviceWorker.register(`/sw.js?v=${BUILD}`).catch(() => { /* the app works the same without it */ }); };
    if (document.readyState === 'complete') { go(); return; }
    window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);
  return null;
}
