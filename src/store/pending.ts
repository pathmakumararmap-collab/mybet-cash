import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Draft } from './session';

/**
 * A money action whose answer never arrived (the connection dropped). It is saved on the phone,
 * so even if the app is closed, the next start keeps asking the server until the result is known.
 * While it exists, no new money action can be started.
 */
export type PendingOp = {
  /** The Idempotency-Key the action was sent with; the server looks it up by this. */
  key: string;
  kind: Draft['kind'];
  amount: number;
  gameId?: string;
  playerName?: string;
  /** Which agent sent it, so another agent logging in on this phone isn't blocked. */
  eposId: string;
  startedAt: string;
};

type PendingState = {
  op: PendingOp | null;
  setOp: (op: PendingOp | null) => void;
};

export const usePending = create<PendingState>()(
  persist(
    (set) => ({
      op: null,
      setOp: (op) => set({ op }),
    }),
    { name: 'mybetcash.pending', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export function opFromDraft(draft: Draft, eposId: string): PendingOp {
  const base = { key: draft.key, kind: draft.kind, eposId, startedAt: new Date().toISOString() };
  if (draft.kind === 'deposit') return { ...base, amount: draft.amount, gameId: draft.player.gameId, playerName: draft.player.name };
  if (draft.kind === 'payout')
    return { ...base, amount: draft.withdrawal.amount, gameId: draft.withdrawal.gameId, playerName: draft.withdrawal.playerName };
  return { ...base, amount: draft.amount };
}

/** Called when a money call ends with a dropped connection: remember it and show "Checking…". */
export function beginChecking(draft: Draft, eposId: string) {
  usePending.getState().setOp(opFromDraft(draft, eposId));
  router.replace('/checking');
}
