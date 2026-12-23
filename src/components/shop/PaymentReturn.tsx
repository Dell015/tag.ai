'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Sheet } from '@/components/ui';
import { refreshAccount } from '@/components/AuthSync';
import { CONTACT_EMAIL } from '@/lib/contact';
import { myPaymentRequests, type PaymentRequest } from '@/lib/supabase/account';

const EVERY = 3000;
/** PayMongo usually tells us within seconds. After this the player can go on, and the inbox says when the coins are in. */
const PATIENCE = 90_000;

/** Back from the payment page: waits for PayMongo to confirm, then shows the coins (D102). */
export function PaymentReturn({ code, onClose }: { code: string | null; onClose: () => void }) {
  const [req, setReq] = useState<PaymentRequest | null>(null);
  const [slow, setSlow] = useState(false);
  const done = useRef(false);
  useEffect(() => {
    if (!code) return;
    done.current = false; setReq(null); setSlow(false);
    const since = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let gone = false;
    const look = async () => {
      const r = await myPaymentRequests();
      if (gone) return;
      const mine = r.ok ? r.data?.find((x) => x.ref === code) : undefined;
      if (mine) setReq(mine);
      if (mine?.status === 'paid') { if (!done.current) { done.current = true; void refreshAccount(); } return; }
      if (Date.now() - since > PATIENCE) { setSlow(true); return; }
      timer = setTimeout(() => void look(), EVERY);
    };
    void look();
    return () => { gone = true; clearTimeout(timer); };
  }, [code]);

  const paid = req?.status === 'paid';
  return (
    <Sheet open={!!code} onClose={onClose} title={paid ? 'Coins added' : 'Checking your payment'}>
      <div className="pb-2" aria-live="polite">
        {paid
          ? <p className="display text-5xl">{req.coins} coins</p>
          : slow
            ? <p className="text-lg text-muted">This takes longer than usual. You can go on playing. Your inbox says when the coins are in.</p>
            : <p className="text-lg text-muted">This takes a few seconds.</p>}
        {!paid && <p className="mt-3 text-base">Your code is <b>{code}</b>.{slow && <> Paid and no coins after an hour? Email it to {CONTACT_EMAIL}.</>}</p>}
        <div className="mt-6"><Button size="lg" full variant={paid || slow ? 'primary' : 'secondary'} onClick={onClose}>{paid ? 'Done' : 'Close'}</Button></div>
      </div>
    </Sheet>
  );
}
