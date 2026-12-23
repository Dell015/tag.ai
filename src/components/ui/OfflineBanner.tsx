'use client';
import { useEffect, useState } from 'react';

const SHOW_MS = 5000;

/** Says once that the internet is gone, then steps aside: it sits over the top buttons, and a game may go on for hours like this. */
export function OfflineBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(t);
      setShow(!navigator.onLine);
      if (!navigator.onLine) t = setTimeout(() => setShow(false), SHOW_MS);
    };
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { clearTimeout(t); window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  if (!show) return null;
  return <div role="status" className="safe-top pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto max-w-md bg-raised px-4 py-2 text-center text-sm font-bold">No connection. You can still play.</div>;
}
