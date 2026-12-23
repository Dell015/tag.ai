'use client';
import { useEffect } from 'react';
import { Button } from '@/components/ui';
import { logError } from '@/lib/error-log';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { logError(error); }, [error]);
  return (
    <div className="flex min-h-dvh flex-col justify-center px-5">
      <h1 className="text-[5rem] leading-[0.9]">Something broke.</h1>
      <p className="mt-4 text-lg text-muted">Your game is saved. Try again.</p>
      <div className="mt-8 space-y-3">
        <Button size="lg" full onClick={reset}>Try again</Button>
        {/* A full page load on purpose: it starts the app fresh after a crash. */}
        {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
        <Button size="lg" variant="secondary" full onClick={() => window.location.assign('/')}>Go home</Button>
      </div>
    </div>
  );
}
