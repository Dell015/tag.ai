'use client';
import { LegalPage } from '@/components/legal/LegalPage';
import { CONTACT_EMAIL } from '@/lib/contact';

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}?subject=TagAi%20privacy`} className="font-bold text-text underline decoration-2 underline-offset-4">{CONTACT_EMAIL}</a>;

export default function Page() {
  return (
    <LegalPage title="Privacy" updated="5 November 2026" sections={[
      ['Who we are', <p key="a">TagAi is a drinking game app made in the Philippines. For anything about your data, email <Mail />.</p>],
      ['What we keep when you have an account', <ul key="b" className="list-disc space-y-1 pl-5">
        <li>Your email address and, if you use one, your password (stored scrambled, we cannot read it). If you sign in with Google, we get your email from Google.</li>
        <li>Your player name, colour or profile photo, and your friend code.</li>
        <li>That you confirmed you are 18 or older. We never store your birth date: it is checked on your phone and thrown away.</li>
        <li>Your coins: every top up, gift and spend, so your balance is always right.</li>
        <li>Coin purchases: the package, the reference code and the receipt screenshot if you upload one. Receipts are private; only the admin can open them.</li>
        <li>What you add: cards you post or suggest, cheers, reports, liked and trashed cards, your own decks.</li>
        <li>Friends and rooms: who you are friends with, the rooms you join and when you were last online (friends see an online dot).</li>
        <li>A record of important actions (coins, payments, reports, admin changes) so mistakes and abuse can be traced.</li>
      </ul>],
      ['What stays on your phone', <p key="c">Your settings, the game in progress and guests you add by name are kept on your phone only. Guests are never sent to us.</p>],
      ['What we do not do', <ul key="d" className="list-disc space-y-1 pl-5">
        <li>No ads and no ad tracking.</li>
        <li>We do not sell or rent your data to anyone.</li>
        <li>No tracking cookies. TagAi only uses the storage it needs to keep you signed in and remember your settings, so there is no cookie banner.</li>
      </ul>],
      ['Who helps us run TagAi', <p key="e">Supabase stores the database, sign in and photos. Vercel hosts the app. Google handles Google sign in if you choose it. Payments go straight to GCash or the bank; we only see what you send us.</p>],
      ['Your rights', <p key="f">Under the Data Privacy Act of 2012 you can ask to see, correct or delete your data. Email <Mail /> from your account email. We reply within 7 days. Deleting your account removes your profile, photo, posts and friends; coin records are kept as long as the law asks us to keep payment records.</p>],
      ['How long we keep things', <p key="g">Rooms are deleted after an hour with nobody online. Your account data stays until you ask us to delete it.</p>],
      ['Children', <p key="h">TagAi is for adults 18 and over. If we learn an account belongs to someone younger, we delete it.</p>],
    ]} />
  );
}
