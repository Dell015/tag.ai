'use client';
import { LegalPage } from '@/components/legal/LegalPage';
import { CONTACT_EMAIL } from '@/lib/contact';

export default function Page() {
  return (
    <LegalPage title="Terms of use" updated="5 November 2026" sections={[
      ['Who can play', <p key="a">TagAi is for people 18 and over. You are responsible for how much you drink and for getting home safely. Any card can be skipped, and nobody has to drink.</p>],
      ['Your account', <p key="b">Keep your password to yourself. One account per person. We may suspend accounts that cheat, farm coins or harass other players.</p>],
      ['Coins', <ul key="c" className="list-disc space-y-1 pl-5">
        <li>Coins unlock decks and packs for good. Playing a game costs no coins.</li>
        <li>Coins have no cash value and cannot be exchanged for money or moved to another account.</li>
        <li>A deck or pack you unlock stays yours. Unlocks are not refunded.</li>
      </ul>],
      ['Buying coins', <p key="d">For now you pay by GCash or bank transfer QR and we add the coins by hand, usually within 15 minutes. If they have not arrived after a day, email {CONTACT_EMAIL} with your code (it starts with TG-) and we will fix it or return your money.</p>],
      ['Cards you post', <p key="e">Cards you write stay yours, but you let TagAi show them to other players and put the best ones in decks. Do not post anything hateful, illegal, about a real private person, or sexual content involving anyone under 18. We remove cards and photos that break these rules.</p>],
      ['If something goes wrong', <p key="f">TagAi is a game in beta and may have bugs. We are not responsible for what happens at your table. Play kindly and stop if someone is not okay.</p>],
      ['Changes', <p key="g">We may update these terms. We will tell you in the app before a change that matters takes effect.</p>],
    ]} />
  );
}
