'use client';
import Link from 'next/link';
import { LegalPage } from '@/components/legal/LegalPage';
import { CONTACT_EMAIL } from '@/lib/contact';
import { captchaOn } from '@/lib/captcha';
import { payOnlineSetUp } from '@/lib/supabase/pay-online';

const Mail = () => <a href={`mailto:${CONTACT_EMAIL}?subject=TagAi%20privacy`} className="font-bold text-text underline decoration-2 underline-offset-4">{CONTACT_EMAIL}</a>;

export default function Page() {
  return (
    <LegalPage title="Privacy" updated="24 December 2026" sections={[
      ['Who we are', <p key="a">TagAi is a drinking game app made in the Philippines. For anything about your data, email <Mail />.</p>],
      ['What we keep when you have an account', <ul key="b" className="list-disc space-y-1 pl-5">
        <li>Your email address and, if you use one, your password (stored scrambled, we cannot read it). If you sign in with Google, we get your email from Google.</li>
        <li>Your nickname, colour or profile photo, and your invite code. If someone invited you, we keep who did, so you both get your coins.</li>
        <li>That you confirmed you are 18 or older. We never store your birth date: it is checked on your phone and thrown away.</li>
        <li>Your coins: every top up, gift and spend, so your balance is always right.</li>
        <li>Coin purchases: the package, the reference code and the payment screenshot if you upload one. Screenshots are private; only the admin can open them.</li>
        <li>What you add: cards you post or suggest, cheers, reports, liked and trashed cards, your own decks.</li>
        <li>When you started and finished your first game, so the welcome coins are given once.</li>
        <li>A record of important actions (coins, payments, reports, admin changes) so mistakes and abuse can be traced.</li>
        <li>If we block an account, the reason and the date.</li>
      </ul>],
      ['What we count', <p key="c1">We count how many people sign up, how many games start and finish, how many cards were played before a game ended, and how many decks are unlocked. These are totals for each day. They do not say who played, who was at the table or which cards came up.</p>],
      ['When the app breaks', <p key="c2">If TagAi crashes, it sends us the error message, the screen it happened on, the app version and the kind of phone (for example iPhone 18, Safari). It does not send your name, email, game or cards. We delete these reports after 60 days without the same crash.</p>],
      ['What stays on your phone', <p key="c">Your settings, the game in progress and the names of the people you add are kept on your phone only. Those names are never sent to us. Your phone also remembers which cards it showed, so new games repeat fewer. The app itself is also saved on your phone, so it opens without internet.</p>],
      ['What we do not do', <ul key="d" className="list-disc space-y-1 pl-5">
        <li>No ads and no ad tracking.</li>
        <li>We do not sell or rent your data to anyone.</li>
        <li>No tracking cookies. TagAi only uses the storage it needs to keep you signed in and remember your settings, so there is no cookie banner.</li>
      </ul>],
      ['Who helps us run TagAi', <p key="e">Supabase stores the database, sign in and photos. Vercel hosts the app. Google handles Google sign in if you choose it. Resend sends the admin an email when you say you paid. QR payments go straight to GCash or the bank; we only see what you send us.{payOnlineSetUp && ' If you pay online, PayMongo runs the payment page and keeps what you type there. We get the amount, the reference code and whether it was paid.'}{captchaOn && ' Cloudflare checks that a sign up or sign in comes from a person and not a program. For that it looks at your browser and internet address.'}</p>],
      ['Delete your account', <p key="f1">Go to <Link href="/me/settings" className="font-bold text-text underline decoration-2 underline-offset-4">Settings</Link> and tap Delete account. It happens right away: your email, nickname, photo, coins, payment screenshots, liked cards, decks and posts are removed, and your name is taken out of the action record and off any card you wrote. We keep the amount, date and reference code of coins you paid for, with nothing that says it was you, because the law asks us to keep payment records. Cards you suggested that are already in the game stay, without your name.</p>],
      ['Your rights', <p key="f">Under the Data Privacy Act of 2012 you can ask to see, correct or delete your data. Email <Mail /> from your account email. We reply within 7 days.</p>],
      ['How long we keep things', <p key="g">Your account data stays until you delete your account or ask us to.</p>],
      ['Children', <p key="h">TagAi is for adults 18 and over. If we learn an account belongs to someone younger, we delete it.</p>],
    ]} />
  );
}
