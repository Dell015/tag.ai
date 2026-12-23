'use client';
import { useEffect } from 'react';
import { logError } from '@/lib/error-log';

/** Listens for crashes that no screen caught and sends them to Admin, Errors. Renders nothing. */
export function ErrorLog() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => logError(e.error ?? e.message);
    const onReject = (e: PromiseRejectionEvent) => logError(e.reason);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onReject);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onReject); };
  }, []);
  return null;
}
