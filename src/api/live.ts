/**
 * Client for the real Mybet Laravel API.
 * It is used when EXPO_PUBLIC_API_URL is set (see README). Every endpoint here must return
 * JSON in the shapes from ./types.ts. Errors must return { "code": "<ApiErrorCode>", "message": "..." }.
 * Money-moving calls send an Idempotency-Key header so a double tap never moves money twice.
 */
import { getToken } from '@/lib/secure';

import { ApiError, ApiErrorCode, MybetCashApi, TxQuery } from './types';

const BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

/** A request with no answer after this long counts as a dropped connection. */
const TIMEOUT_MS = 20_000;

async function call<T>(method: string, path: string, body?: unknown, extraHeaders?: Record<string, string>): Promise<T> {
  const token = await getToken();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal: abort.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // No answer (offline or timed out). For money calls the app then asks /operations/{key}.
    throw new ApiError('NETWORK');
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (data?.code as ApiErrorCode | undefined) ?? (res.status === 401 ? 'UNAUTHENTICATED' : 'UNKNOWN');
    throw new ApiError(code, data?.message);
  }
  return data as T;
}

function qs(q: TxQuery) {
  const p = new URLSearchParams({ from: q.from.toISOString(), to: q.to.toISOString() });
  if (q.type && q.type !== 'all') p.set('type', q.type);
  if (q.search) p.set('search', q.search);
  if (q.limit) p.set('limit', String(q.limit));
  return p.toString();
}

export const liveApi: MybetCashApi = {
  login: (username, password) => call('POST', '/agent/login', { username, password }),
  me: () => call('GET', '/agent/me'),
  logout: () => call('POST', '/agent/logout'),
  getWallet: () => call('GET', '/agent/wallet'),
  getTransactions: (q) => call('GET', `/agent/transactions?${qs(q)}`),
  lookupPlayer: (gameId) => call('GET', `/agent/players/${encodeURIComponent(gameId)}`),
  deposit: ({ idempotencyKey, ...body }) =>
    call('POST', '/agent/deposits', body, { 'Idempotency-Key': idempotencyKey }),
  getPendingWithdrawals: () => call('GET', '/agent/withdrawals/pending'),
  lookupWithdrawal: (code) => call('GET', `/agent/withdrawals/by-code/${encodeURIComponent(code)}`),
  cancelDeposit: ({ transactionId, idempotencyKey }) =>
    call('POST', `/agent/deposits/${encodeURIComponent(transactionId)}/cancel`, {}, { 'Idempotency-Key': idempotencyKey }),
  payout: ({ idempotencyKey, ...body }) =>
    call('POST', '/agent/payouts', body, { 'Idempotency-Key': idempotencyKey }),
  sendToWm: ({ idempotencyKey, ...body }) =>
    call('POST', '/agent/wm-transfers', body, { 'Idempotency-Key': idempotencyKey }),
  getOperation: (key) => call('GET', `/agent/operations/${encodeURIComponent(key)}`),
  registerPush: (reg) => call('POST', '/agent/push-tokens', reg),
  unregisterPush: (token) => call('DELETE', `/agent/push-tokens/${encodeURIComponent(token)}`),
  getLatestRelease: () => call('GET', '/app/android/latest'),
  getNotifications: ({ from, to }) =>
    call('GET', `/agent/notifications?${new URLSearchParams({ from: from.toISOString(), to: to.toISOString() })}`),
  getUnreadCount: async () => (await call<{ count: number }>('GET', '/agent/notifications/unread-count')).count,
  markNotificationsRead: (ids) => call('POST', '/agent/notifications/read', ids === 'all' ? { all: true } : { ids }),
  verifyPin: (pin) => call('POST', '/agent/pin/verify', { pin }),
  changePin: (current, next) => call('POST', '/agent/pin', { current, next }),
};
