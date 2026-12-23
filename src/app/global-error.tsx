'use client';
import { useEffect } from 'react';
import { logError } from '@/lib/error-log';

/** Shown when even the frame of the app breaks, so it cannot use any of our own components or styles. */
export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => { logError(error); }, [error]);
  const button = { display: 'block', width: '100%', marginTop: 24, minHeight: 52, border: 0, borderRadius: 14, background: '#FFC72C', color: '#181310', fontWeight: 800, fontSize: 19 } as const;
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100dvh', background: '#181310', color: '#F4F1EC', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', padding: 24, boxSizing: 'border-box' }}>
        <main style={{ width: '100%', maxWidth: 420, margin: '0 auto' }}>
          <title>Something broke, TagAi</title>
          <h1 style={{ fontSize: 40, lineHeight: 1, margin: 0 }}>Something broke.</h1>
          <p style={{ fontSize: 18, opacity: 0.8 }}>Your game is saved. Open TagAi again.</p>
          {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
          <button style={button} onClick={() => window.location.assign('/')}>Open TagAi</button>
        </main>
      </body>
    </html>
  );
}
