'use client';
import { useRouter } from 'next/navigation';
import { Badge, Screen } from '@/components/ui';

/** Shared look for the privacy policy and the terms: a draft badge, an updated date and plain sections. */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: [string, React.ReactNode][] }) {
  const router = useRouter();
  return (
    <Screen title={title} onBack={() => router.back()}>
      <div className="flex flex-wrap items-center gap-3"><Badge tone="line">Draft</Badge><span className="text-base text-muted">Last updated {updated}</span></div>
      <p className="mt-4 text-lg text-muted">Written in plain words for the beta. A lawyer will review it before TagAi opens to the public, and we will tell you in the app when it changes.</p>
      {sections.map(([h, body]) => (
        <section key={h}>
          <h2 className="mb-1 mt-8 text-3xl">{h}</h2>
          <div className="space-y-2 text-lg text-muted">{body}</div>
        </section>
      ))}
    </Screen>
  );
}
