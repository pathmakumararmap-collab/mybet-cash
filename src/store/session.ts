import { create } from 'zustand';

import { Agent, api, PendingWithdrawal, Player, Receipt, Wallet, Withdrawal } from '@/api';
import { unregisterPush } from '@/lib/push';
import { getToken, saveToken } from '@/lib/secure';

type SessionState = {
  ready: boolean;
  signedIn: boolean;
  agent: Agent | null;
  wallet: Wallet | null;
  bootstrap: () => Promise<void>;
  signIn: (username: string, password: string, remember: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  refreshWallet: () => Promise<void>;
};

export const useSession = create<SessionState>((set, get) => ({
  ready: false,
  signedIn: false,
  agent: null,
  wallet: null,

  async bootstrap() {
    try {
      const token = await getToken();
      if (token) {
        const agent = await api.me();
        const wallet = await api.getWallet();
        set({ signedIn: true, agent, wallet });
      }
    } catch {
      await saveToken(null);
    } finally {
      set({ ready: true });
    }
  },

  async signIn(username, password, remember) {
    const { token, agent } = await api.login(username, password);
    await saveToken(token, remember);
    const wallet = await api.getWallet();
    set({ signedIn: true, agent, wallet });
  },

  async signOut() {
    // Stop this phone getting the agent's alerts (needs the token, so before logout).
    await unregisterPush().catch(() => {});
    try {
      await api.logout();
    } catch {
      // Logging out locally is enough if the server call fails.
    }
    await saveToken(null);
    set({ signedIn: false, agent: null, wallet: null });
  },

  async refreshWallet() {
    if (!get().signedIn) return;
    const wallet = await api.getWallet();
    set({ wallet });
  },
}));

/** The money action waiting for the PIN screen, and the receipt it produced. */
export type Draft =
  | { kind: 'deposit'; player: Player; amount: number; bankRef?: string; key: string }
  | { kind: 'payout'; withdrawal: Withdrawal; transferRef?: string; key: string }
  | { kind: 'to_wm'; amount: number; key: string };

type FlowState = {
  draft: Draft | null;
  receipt: Receipt | null;
  pending: PendingWithdrawal[];
  setDraft: (d: Draft | null) => void;
  setReceipt: (r: Receipt | null) => void;
  setPending: (p: PendingWithdrawal[]) => void;
};

export const useFlow = create<FlowState>((set) => ({
  draft: null,
  receipt: null,
  pending: [],
  setDraft: (draft) => set({ draft }),
  setReceipt: (receipt) => set({ receipt }),
  setPending: (pending) => set({ pending }),
}));
