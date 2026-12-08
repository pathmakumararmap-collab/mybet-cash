/**
 * In-memory stand-in for the Mybet Laravel API.
 * Balances and transactions change as you use the app, so every screen can be tried before the
 * backend exists. Data resets when the app reloads.
 *
 * Demo login:  username "demo"   password "mybet123"   PIN "1234"
 * Deposit cancel: R. Kumar (2215570031) starts betting 10 seconds after a deposit, so his
 * deposits can't be cancelled after that. Other players never bet within 3 minutes.
 * Dropped connection: a deposit to A. Fernando (2188002417) goes through but the answer is
 * lost; a deposit to S. Jayasinghe (2176648120) never reaches the server. Both show "Checking…"
 * (once per deposit), then the real result.
 */
import { getToken } from '@/lib/secure';

import {
  Agent,
  ApiError,
  AppNotification,
  MybetCashApi,
  PendingWithdrawal,
  Player,
  Receipt,
  Transaction,
  TxQuery,
  Wallet,
  Withdrawal,
} from './types';

const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const CANCEL_WINDOW = 3 * 60_000;
/** Players who bet straight after a deposit, and how soon (ms). */
const BETS_AFTER: Record<string, number> = { '2215570031': 10_000 };
/** Players whose first deposit attempt loses the connection: after = answer lost, before = request lost. */
const DROPS: Record<string, 'after' | 'before'> = { '2188002417': 'after', '2176648120': 'before' };

/**
 * Two demo accounts (same password "mybet123" and PIN "1234"):
 *   demo / 2004517  master agent, has Web Management and 6 sub agents
 *   sub  / 2004588  sub agent under 2004517: no Web Management, top-ups come from the master
 * Logging in as the other account starts its own fresh demo data.
 */
const ACCOUNTS: Record<Agent['role'], { logins: string[]; agent: Agent; balance: number }> = {
  master: {
    logins: ['demo', '2004517'],
    balance: 128659.16,
    agent: {
      id: 'agt_1',
      eposId: '2004517',
      name: 'Demo Agent',
      role: 'master',
      subAgentCount: 6,
      verified: true,
      address: { title: '[City] · Mybet Cash Desk 01', line: 'Sri Lanka, [City]' },
    },
  },
  sub: {
    logins: ['sub', '2004588'],
    balance: 18450,
    agent: {
      id: 'agt_2',
      eposId: '2004588',
      name: 'Demo Sub Agent',
      role: 'sub',
      masterEposId: '2004517',
      verified: true,
      address: { title: '[City] · Mybet Cash Desk 02', line: 'Sri Lanka, [City]' },
    },
  },
};
let agent: Agent = ACCOUNTS.master.agent;

const players: Record<string, Player> = {
  '2193356610': { gameId: '2193356610', name: 'K. Perera', status: 'active' },
  '2207413958': { gameId: '2207413958', name: 'N. Silva', status: 'active' },
  '2215570031': { gameId: '2215570031', name: 'R. Kumar', status: 'active' },
  '2188002417': { gameId: '2188002417', name: 'A. Fernando', status: 'active' },
  '2176648120': { gameId: '2176648120', name: 'S. Jayasinghe', status: 'active' },
  '2219904452': { gameId: '2219904452', name: 'M. Rathnayake', status: 'active' },
  '1111111111': { gameId: '1111111111', name: 'Blocked Player', status: 'blocked' },
};

const state = {
  token: null as string | null,
  pin: '1234',
  wallet: {
    balance: 128659.16,
    dailyLimit: null,
    usedDepositToday: 0,
    usedWithdrawalToday: 0,
  } as Wallet,
  transactions: [] as Transaction[],
  withdrawals: [] as Withdrawal[],
  notifications: [] as AppNotification[],
  receipts: new Map<string, Receipt>(),
  cancels: new Map<string, { transaction: Transaction; balanceAfter: number }>(),
  /** Deposit id → when the player first bet with it */
  playedAt: new Map<string, number>(),
  /** Idempotency keys that already had their one dropped connection */
  dropped: new Set<string>(),
  opChecks: new Map<string, number>(),
  nextId: 1048700,
};

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Deterministic sample history for the last 40 days, for the logged-in account. */
function seed() {
  const sub = agent.role === 'sub';
  state.wallet = { balance: ACCOUNTS[agent.role].balance, dailyLimit: null, usedDepositToday: 0, usedWithdrawalToday: 0 };
  state.receipts.clear();
  state.cancels.clear();
  state.playedAt.clear();
  const ids = Object.keys(players).filter((k) => players[k].status === 'active');
  let r = sub ? 11 : 7;
  const rand = () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
  const now = Date.now();
  const list: Transaction[] = [];
  let n = 1048000;
  for (let day = 40; day >= 0; day--) {
    const count = day === 0 ? 3 : (sub ? 1 : 2) + Math.floor(rand() * (sub ? 3 : 4));
    for (let i = 0; i < count; i++) {
      const at = startOfToday() - day * DAY + (9 + Math.floor(rand() * 10)) * HOUR + Math.floor(rand() * 59) * 60_000;
      if (at > now) continue;
      const isDeposit = rand() > 0.35;
      const amounts = sub ? [500, 1000, 1500, 2000, 2500, 3000] : [500, 1000, 1500, 2000, 2500, 5000, 7500, 10000];
      const amount = amounts[Math.floor(rand() * amounts.length)];
      const id = n++;
      list.push({
        id: String(id),
        type: isDeposit ? 'deposit' : 'withdrawal',
        amount: isDeposit ? amount : -amount,
        gameId: ids[Math.floor(rand() * ids.length)],
        reference: rand() > 0.55 ? `TR${(id * 7919) % 1_000_000}` : undefined,
        status: day > 0 && rand() > 0.94 ? 'cancelled' : 'success',
        createdAt: new Date(at).toISOString(),
      });
    }
    // Masters get MBC from Mybet through Web Management; sub agents get it from their master.
    if (sub ? day % 5 === 2 : day % 9 === 3) {
      const amount = sub ? 15000 + (day % 3) * 5000 : 42718 + day * 100;
      list.push({ id: String(n++), type: 'topup', amount, status: 'success', createdAt: new Date(startOfToday() - day * DAY + 8 * HOUR).toISOString() });
    }
    if (!sub && day === 12) {
      list.push({ id: String(n++), type: 'to_wm', amount: -20000, status: 'success', createdAt: new Date(startOfToday() - day * DAY + 17 * HOUR).toISOString() });
    }
  }
  // A deposit made 40 seconds ago, so the cancel timer can be seen straight after login.
  list.push({ id: String(n++), type: 'deposit', amount: 2000, gameId: '2193356610', reference: 'TR40517', status: 'success', createdAt: new Date(now - 40_000).toISOString() });
  state.transactions = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const today = startOfToday();
  for (const t of state.transactions) {
    if (Date.parse(t.createdAt) < today || t.status !== 'success') continue;
    if (t.type === 'deposit') state.wallet.usedDepositToday += t.amount;
    if (t.type === 'withdrawal') state.wallet.usedWithdrawalToday += -t.amount;
  }
  const subRequests: Withdrawal[] = [
    {
      id: '1048640',
      code: 'S5D1',
      gameId: '2219904452',
      playerName: players['2219904452'].name,
      amount: 2500,
      requestedAt: new Date(now - 90 * 60_000).toISOString(),
      expiresAt: new Date(now + 22 * HOUR).toISOString(),
    },
  ];
  state.withdrawals = sub ? subRequests : [
    {
      id: '1048593',
      code: 'K7Q2',
      gameId: '2207413958',
      playerName: players['2207413958'].name,
      amount: 3500,
      requestedAt: new Date(now - 2 * HOUR).toISOString(),
      expiresAt: new Date(now + 22 * HOUR).toISOString(),
    },
    {
      id: '1048611',
      code: 'M3X9',
      gameId: '2215570031',
      playerName: players['2215570031'].name,
      amount: 12000,
      requestedAt: new Date(now - 4 * HOUR).toISOString(),
      expiresAt: new Date(now + 20 * HOUR).toISOString(),
    },
  ];

  // Bell: top-ups, requests to this agent's address, last month's commission and one admin notice.
  const recent = (iso: string) => now - Date.parse(iso) < 4 * DAY;
  const notes: AppNotification[] = state.transactions
    .filter((t) => t.type === 'topup')
    .map((t) => ({ id: `n${t.id}`, kind: 'topup', amount: t.amount, read: !recent(t.createdAt), createdAt: t.createdAt }));
  for (const w of state.withdrawals) {
    notes.push({ id: `n${w.id}`, kind: 'withdrawal_request', amount: w.amount, gameId: w.gameId, playerName: w.playerName, read: false, createdAt: w.requestedAt });
  }
  const firstOfMonth = new Date();
  firstOfMonth.setDate(1);
  firstOfMonth.setHours(10, 0, 0, 0);
  // Commission goes to the master's Web Management (for the master's and the sub agents' work).
  if (!sub) notes.push({ id: 'n-comm', kind: 'commission', amount: 18452.3, read: !recent(firstOfMonth.toISOString()), createdAt: firstOfMonth.toISOString() });
  notes.push({
    id: 'n-notice',
    kind: 'notice',
    title: 'Deposit cancel',
    body: 'A wrong deposit can now be cancelled within 3 minutes from Recent transactions, if the player has not played with it yet.',
    read: false,
    createdAt: new Date(now - 26 * HOUR).toISOString(),
  });
  state.notifications = notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
seed();

/** Changes the demo account; a different account gets its own fresh data. */
function switchTo(role: Agent['role']) {
  if (agent.role === role) return;
  agent = ACCOUNTS[role].agent;
  seed();
}

function requireAuth() {
  if (!state.token) throw new ApiError('UNAUTHENTICATED');
}

function checkPin(pin: string) {
  if (pin !== state.pin) throw new ApiError('WRONG_PIN');
}

function record(type: Transaction['type'], amount: number, gameId?: string, reference?: string): Transaction {
  const tx: Transaction = { id: String(state.nextId++), type, amount, gameId, reference, status: 'success', createdAt: new Date().toISOString() };
  state.transactions.unshift(tx);
  return tx;
}

/** Seconds left to cancel this deposit right now (0 = can't). */
function cancelLeft(t: Transaction) {
  if (t.type !== 'deposit' || t.status !== 'success') return 0;
  const now = Date.now();
  const played = state.playedAt.get(t.id);
  if (played !== undefined && now >= played) return 0;
  const left = Date.parse(t.createdAt) + CANCEL_WINDOW - now;
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

function idempotent(key: string, run: () => Receipt): Receipt {
  const done = state.receipts.get(key);
  if (done) return done;
  const receipt = run();
  state.receipts.set(key, receipt);
  return receipt;
}

export const mockApi: MybetCashApi = {
  async login(username, password) {
    await wait(600);
    const u = username.trim().toLowerCase();
    const account = Object.values(ACCOUNTS).find((a) => a.logins.includes(u));
    if (!account || password !== 'mybet123') throw new ApiError('INVALID_CREDENTIALS');
    switchTo(account.agent.role);
    state.token = `mock-token:${agent.role}`;
    return { token: state.token, agent };
  },

  async me() {
    await wait(200);
    // After an app restart the saved token says which demo account was logged in.
    const saved = await getToken();
    switchTo(saved?.endsWith(':sub') ? 'sub' : 'master');
    state.token = saved ?? `mock-token:${agent.role}`;
    return agent;
  },

  async logout() {
    await wait(150);
    state.token = null;
  },

  async getWallet() {
    await wait(250);
    requireAuth();
    return { ...state.wallet };
  },

  async getTransactions(q: TxQuery) {
    await wait(300);
    requireAuth();
    const from = q.from.getTime();
    const to = q.to.getTime();
    let list = state.transactions.filter((t) => {
      const at = Date.parse(t.createdAt);
      return at >= from && at <= to;
    });
    if (q.type && q.type !== 'all') list = list.filter((t) => t.type === q.type);
    const s = q.search?.trim();
    if (s) list = list.filter((t) => t.gameId?.includes(s) || t.id.includes(s));
    if (q.limit) list = list.slice(0, q.limit);
    return list.map((t) => ({ ...t, cancelSecondsLeft: cancelLeft(t) || undefined }));
  },

  async lookupPlayer(gameId) {
    await wait(400);
    requireAuth();
    const p = players[gameId.trim()];
    if (!p) throw new ApiError('PLAYER_NOT_FOUND');
    return p;
  },

  async deposit({ gameId, amount, pin, bankRef, idempotencyKey }) {
    await wait(700);
    requireAuth();
    // The PIN is optional for deposits (Settings → PIN for deposits). When it is sent, it must match.
    if (pin !== undefined) checkPin(pin);
    const drop = state.dropped.has(idempotencyKey) ? undefined : DROPS[gameId];
    if (drop) state.dropped.add(idempotencyKey);
    if (drop === 'before') throw new ApiError('NETWORK');
    const receipt = idempotent(idempotencyKey, () => {
      const p = players[gameId];
      if (!p) throw new ApiError('PLAYER_NOT_FOUND');
      if (p.status !== 'active') throw new ApiError('PLAYER_BLOCKED');
      if (amount > state.wallet.balance) throw new ApiError('INSUFFICIENT_BALANCE');
      const limit = state.wallet.dailyLimit;
      if (limit !== null && state.wallet.usedDepositToday + amount > limit) throw new ApiError('DAILY_LIMIT');
      state.wallet.balance = round(state.wallet.balance - amount);
      state.wallet.usedDepositToday += amount;
      const tx = record('deposit', amount, gameId, bankRef);
      if (BETS_AFTER[gameId] !== undefined) state.playedAt.set(tx.id, Date.now() + BETS_AFTER[gameId]);
      return { kind: 'deposit', transactionId: tx.id, amount, gameId, playerName: p.name, reference: bankRef, createdAt: tx.createdAt, balanceAfter: state.wallet.balance };
    });
    if (drop === 'after') throw new ApiError('NETWORK');
    return receipt;
  },

  async getOperation(key) {
    await wait(1800);
    requireAuth();
    // Like a busy server: the first two checks say "still processing".
    const n = (state.opChecks.get(key) ?? 0) + 1;
    state.opChecks.set(key, n);
    if (n <= 2) return { status: 'processing' };
    const receipt = state.receipts.get(key);
    return receipt ? { status: 'done', receipt } : { status: 'not_found' };
  },

  async registerPush() {
    await wait(150);
    requireAuth();
  },

  async unregisterPush() {
    await wait(150);
  },

  async getLatestRelease() {
    await wait(300);
    // The mock never offers a newer build; the real server returns the newest APK.
    return { versionCode: 1, versionName: '1.0.0', apkUrl: '', sha256: '', minVersionCode: 1 };
  },

  async cancelDeposit({ transactionId, idempotencyKey }) {
    await wait(600);
    requireAuth();
    const done = state.cancels.get(idempotencyKey);
    if (done) return done;
    const tx = state.transactions.find((t) => t.id === transactionId);
    if (!tx || tx.type !== 'deposit' || tx.status !== 'success') throw new ApiError('NOT_CANCELLABLE');
    // The real server must do these checks and the refund in one database transaction, with the
    // player's wallet row locked, so a bet placed at the same moment can't slip through.
    const played = state.playedAt.get(tx.id);
    if (played !== undefined && Date.now() >= played) throw new ApiError('PLAYER_PLAYED');
    if (cancelLeft(tx) === 0) throw new ApiError('CANCEL_EXPIRED');
    tx.status = 'cancelled';
    state.wallet.balance = round(state.wallet.balance + tx.amount);
    state.wallet.usedDepositToday -= tx.amount;
    const result = { transaction: { ...tx }, balanceAfter: state.wallet.balance };
    state.cancels.set(idempotencyKey, result);
    return result;
  },

  async getPendingWithdrawals(): Promise<PendingWithdrawal[]> {
    await wait(300);
    requireAuth();
    const now = Date.now();
    return state.withdrawals
      .filter((w) => Date.parse(w.expiresAt) > now)
      .map(({ code: _code, expiresAt: _exp, ...rest }) => rest);
  },

  async lookupWithdrawal(code) {
    await wait(450);
    requireAuth();
    const w = state.withdrawals.find((x) => x.code === code.trim().toUpperCase());
    if (!w || Date.parse(w.expiresAt) < Date.now()) throw new ApiError('CODE_INVALID');
    return w;
  },

  async payout({ code, pin, transferRef, idempotencyKey }) {
    await wait(700);
    requireAuth();
    checkPin(pin);
    return idempotent(idempotencyKey, () => {
      const w = state.withdrawals.find((x) => x.code === code.trim().toUpperCase());
      if (!w) throw new ApiError('CODE_INVALID');
      const limit = state.wallet.dailyLimit;
      if (limit !== null && state.wallet.usedWithdrawalToday + w.amount > limit) throw new ApiError('DAILY_LIMIT');
      state.withdrawals = state.withdrawals.filter((x) => x !== w);
      state.wallet.balance = round(state.wallet.balance + w.amount);
      state.wallet.usedWithdrawalToday += w.amount;
      const tx = record('withdrawal', -w.amount, w.gameId, transferRef);
      return { kind: 'payout', transactionId: tx.id, amount: w.amount, gameId: w.gameId, playerName: w.playerName, reference: transferRef, createdAt: tx.createdAt, balanceAfter: state.wallet.balance };
    });
  },

  async sendToWm({ amount, pin, idempotencyKey }) {
    await wait(700);
    requireAuth();
    checkPin(pin);
    return idempotent(idempotencyKey, () => {
      if (agent.role !== 'master') throw new ApiError('NOT_MASTER');
      if (amount > state.wallet.balance) throw new ApiError('INSUFFICIENT_BALANCE');
      state.wallet.balance = round(state.wallet.balance - amount);
      const tx = record('to_wm', -amount);
      return { kind: 'to_wm', transactionId: tx.id, amount, createdAt: tx.createdAt, balanceAfter: state.wallet.balance };
    });
  },

  async getNotifications({ from, to }) {
    await wait(300);
    requireAuth();
    const a = from.getTime();
    const b = to.getTime();
    return state.notifications
      .filter((x) => {
        const at = Date.parse(x.createdAt);
        return at >= a && at <= b;
      })
      .map((x) => ({ ...x }));
  },

  async getUnreadCount() {
    await wait(150);
    requireAuth();
    return state.notifications.filter((x) => !x.read).length;
  },

  async markNotificationsRead(ids) {
    await wait(150);
    requireAuth();
    for (const x of state.notifications) if (ids === 'all' || ids.includes(x.id)) x.read = true;
  },

  async verifyPin(pin) {
    await wait(300);
    checkPin(pin);
  },

  async changePin(current, next) {
    await wait(500);
    checkPin(current);
    state.pin = next;
  },
};

function round(n: number) {
  return Math.round(n * 100) / 100;
}
