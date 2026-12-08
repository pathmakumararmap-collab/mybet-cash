import { liveApi } from './live';
import { mockApi } from './mock';
import type { MybetCashApi, Transaction } from './types';

/** Mock data until EXPO_PUBLIC_API_URL points at the Laravel backend. */
export const USING_MOCK = !process.env.EXPO_PUBLIC_API_URL;

const base: MybetCashApi = USING_MOCK ? mockApi : liveApi;

/**
 * The server says how many seconds are left to cancel a deposit. Turning that into a time on
 * the phone's own clock keeps the countdown right even when the phone's clock is wrong.
 */
function stamp(tx: Transaction): Transaction {
  const left = tx.cancelSecondsLeft ?? 0;
  return left > 0 ? { ...tx, cancelUntil: Date.now() + left * 1000 } : { ...tx, cancelUntil: undefined };
}

export const api: MybetCashApi = {
  ...base,
  getTransactions: async (q) => (await base.getTransactions(q)).map(stamp),
  cancelDeposit: async (input) => {
    const r = await base.cancelDeposit(input);
    return { ...r, transaction: stamp(r.transaction) };
  },
};

export * from './types';
