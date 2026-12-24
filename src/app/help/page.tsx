'use client';
import { CONTACT_EMAIL } from '@/lib/contact';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Screen } from '@/components/ui';
import { cn } from '@/lib/cn';

const STEPS = [
  ['Add players', 'Tap Start a game. Add names in the order you sit, clockwise.'],
  ['Pick decks', 'Choose decks and how many cards to play, then start.'],
  ['Pass the phone', 'Tap the card, then answer or do it.'],
  ['Next or skip', 'Next passes the turn. Skip swaps the card for free, and it does not count.'],
];

const GLOSSARY = [
  ['Deck', 'A set of cards with its own mood, like Barkada or Spicy.'],
  ['Everyone answers', 'The whole table plays this card.'],
  ['Wild card', 'A rare challenge. Fail and take 2 or 3 shots.'],
  ['Rule card', 'A rule that stays on until the next wild card.'],
  ['Card types', 'Truth, dare, rule, vote, and cards with a tool: dice, coin, bottle, wheel, timer.'],
  ['Unlock', 'Pay coins once to play all of a deck for good.'],
  ['Dare', 'A card that asks you to do something instead of answer.'],
  ['Non-drinking mode', 'Every drink on a card becomes a dare.'],
];

const FAQ = [
  ['Do my friends need the app?', 'No. Add their names and pass one phone.'],
  ['What do coins do?', 'They unlock decks and looks. Playing is free.'],
  ['How much is a deck?', '50 coins, or 80 for Adult. Yours for good.'],
  ['What is the Adult deck?', 'Flirty to frank 18+ cards. Only play it if everyone is 18 or older and okay with it.'],
  ['Can we play without alcohol?', 'Yes. Turn on non-drinking mode when you pick decks.'],
  ['How do I remove a card?', 'Tap Trash. You can undo it in Settings.'],
  ['How do I put it on my phone?', 'Open Me, then Settings, then Install TagAi. It shows the steps for your phone.'],
  ['Does it work offline?', 'Yes, once you have opened it with internet. Only the Shop, Cards and account pages need a connection.'],
  ['When do I get my welcome coins?', 'After your first finished game, 5 cards or more.'],
  ['How do I delete my account?', 'Settings, then Delete account. Your coins and decks go with it.'],
  ['Who sees my liked cards?', 'Only you. They are saved to your account.'],
  ['How do I report a card?', 'Pause the game and tap Report card.'],
];

function Item({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b-2 border-line/60">
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[4.25rem] w-full items-center justify-between gap-3 py-3 text-left">
        <span className="text-xl font-bold">{q}</span>
        <span aria-hidden className={cn('text-2xl font-extrabold text-muted transition-transform', open && 'rotate-45')}>+</span>
      </button>
      {open && <p className="pb-4 text-lg text-muted">{a}</p>}
    </div>
  );
}

export default function HelpPage() {
  const router = useRouter();
  return (
    <Screen title="Help" onBack={() => router.back()}>
      <h2 className="mb-2 text-3xl">How to play</h2>
      <ol className="space-y-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-4">
            <span className="display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-2xl text-onaccent">{i + 1}</span>
            <span><span className="block text-xl font-extrabold">{t}</span><span className="text-lg text-muted">{d}</span></span>
          </li>
        ))}
      </ol>

      <h2 className="mb-1 mt-10 text-3xl">Words we use</h2>
      <dl>
        {GLOSSARY.map(([t, d]) => (
          <div key={t} className="border-b-2 border-line/60 py-3"><dt className="text-xl font-extrabold">{t}</dt><dd className="text-lg text-muted">{d}</dd></div>
        ))}
      </dl>

      <h2 className="mb-1 mt-10 text-3xl">Questions</h2>
      <div>{FAQ.map(([q, a]) => <Item key={q} q={q} a={a} />)}</div>

      <h2 className="mb-2 mt-10 text-3xl">Drinking responsibly</h2>
      <ul className="space-y-2 text-lg text-muted">
        <li>Drink water between rounds.</li>
        <li>Skipping is always free. Nobody has to drink.</li>
        <li>Plan your ride home before you start. Never drive after drinking.</li>
        <li>Stop the game if someone is not okay.</li>
      </ul>

      <h2 className="mb-2 mt-10 text-3xl">Contact us</h2>
      <p className="text-lg text-muted">Coins missing, a card that should not be there, or an idea? Email <a href={`mailto:${CONTACT_EMAIL}?subject=TagAi`} className="font-bold text-text underline decoration-2 underline-offset-4">{CONTACT_EMAIL}</a>. We reply within a day. For a payment, add your code (it starts with TG-).</p>
      <p className="mt-3 flex gap-5 text-base text-muted"><Link href="/legal/privacy" className="py-2 underline underline-offset-4">Privacy policy</Link><Link href="/legal/terms" className="py-2 underline underline-offset-4">Terms of use</Link></p>
    </Screen>
  );
}
