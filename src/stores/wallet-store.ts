/**
 * Wallet store: the coin history. The balance itself lives on the profile
 * (`profile.coins`); every change goes through here so it has a ledger row.
 * With an account the server's transactions table is the truth and this is a copy of it.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { lazyStorage } from '@/lib/storage';
import { useProfileStore } from '@/stores/profile-store';
import { useAccountStore } from '@/stores/account-store';

export type TxKind = 'welcome' | 'purchase' | 'pot' | 'refund' | 'topup' | 'referral' | 'shop' | 'reward';

export interface Transaction {
  id: string;
  kind: TxKind;
  amount: number; // signed
  note: string;
  at: number;
}

interface WalletState {
  transactions: Transaction[];
  /**
   * Adds a row and changes the profile balance. Returns false when a debit cannot be covered.
   * With an account the server is the only one that moves coins; `mirror` shows a change the server is making in
   * the same moment (a shop purchase), so the number on screen does not wait for it.
   */
  apply: (kind: TxKind, amount: number, note: string, opts?: { mirror?: boolean }) => boolean;
  clear: () => void;
}

const id = () => `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const r2 = (n: number) => Math.round(n * 100) / 100;

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      transactions: [],
      apply: (kind, amount, note, opts) => {
        const profile = useProfileStore.getState().profile;
        if (!profile || amount === 0) return false;
        if (profile.coins + amount < -1e-9) return false;
        // With an account only the server moves coins (buy_shop_item, codes, gifts, payments). The shop shows its own
        // purchase right away and passes `mirror`; anything else is refused here.
        if (useAccountStore.getState().status !== 'off' && !opts?.mirror) return false;
        useProfileStore.getState().updateProfile({ coins: r2(profile.coins + amount) });
        set({ transactions: [{ id: id(), kind, amount: r2(amount), note, at: Date.now() }, ...get().transactions].slice(0, 200) });
        return true;
      },
      clear: () => set({ transactions: [] }),
    }),
    {
      name: 'tagai-wallet',
      version: 1,
      storage: lazyStorage(),
      skipHydration: true,
      partialize: (s) => ({ transactions: s.transactions }),
    }
  )
);
