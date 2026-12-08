export type Role = 'master' | 'sub';

export type Agent = {
  id: string;
  eposId: string;
  name: string;
  role: Role;
  /** Master agents only */
  subAgentCount?: number;
  /** Sub agents only: their master's EPOS ID */
  masterEposId?: string;
  verified: boolean;
  /** The withdrawal address players pick in the Mybet app */
  address: { title: string; line: string };
};

export type Wallet = {
  /** EPOS balance in MBC, available for deposits */
  balance: number;
  /** Per-day limit for deposits and for withdrawals (MBC) */
  /** null = no daily limit (the default). Mybet can still set one for a single agent if needed. */
  dailyLimit: number | null;
  usedDepositToday: number;
  usedWithdrawalToday: number;
};

export type Player = {
  gameId: string;
  name: string;
  status: 'active' | 'blocked';
};

export type TxType = 'deposit' | 'withdrawal' | 'topup' | 'to_wm';

export type Transaction = {
  id: string;
  type: TxType;
  /** Positive for money the agent received in cash (deposit) or MBC in (top-up); negative otherwise */
  amount: number;
  /** Player Game ID for deposits and withdrawals */
  gameId?: string;
  /** Bank reference (deposit) or transfer reference (pay out), if the agent typed one */
  reference?: string;
  status: 'success' | 'cancelled';
  createdAt: string; // ISO
  /**
   * Deposits only. Seconds left to cancel, counted at the moment the server answered.
   * Missing or 0 means it can't be cancelled: 3 minutes are over, the player already played
   * with the money, or it was cancelled already.
   */
  cancelSecondsLeft?: number;
  /** Added by the app from cancelSecondsLeft: when the cancel option ends, on the phone's clock. */
  cancelUntil?: number;
};

export type PendingWithdrawal = {
  id: string;
  gameId: string;
  playerName: string;
  amount: number;
  requestedAt: string; // ISO
};

export type Withdrawal = PendingWithdrawal & {
  code: string;
  expiresAt: string; // ISO
};

export type Receipt = {
  kind: 'deposit' | 'payout' | 'to_wm';
  transactionId: string;
  amount: number;
  gameId?: string;
  playerName?: string;
  reference?: string;
  createdAt: string; // ISO
  balanceAfter: number;
};

/**
 * What the bell shows. The app builds the title and text from "kind" so they follow the app
 * language. "notice" is free text from Mybet admins (title/body are used as sent).
 */
export type NotificationKind = 'topup' | 'withdrawal_request' | 'commission' | 'notice';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  /** MBC amount for topup, withdrawal_request and commission */
  amount?: number;
  gameId?: string;
  playerName?: string;
  title?: string;
  body?: string;
  read: boolean;
  createdAt: string; // ISO
};

/**
 * What the server knows about a money action, looked up by its Idempotency-Key.
 * Used when the connection dropped and the app doesn't know if the action went through.
 */
export type OperationStatus =
  | { status: 'done'; receipt: Receipt }
  | { status: 'processing' }
  | { status: 'not_found' };

/** Push notification registration for this phone. */
export type PushRegistration = { token: string; platform: 'android' | 'ios'; deviceName?: string };

/** Latest Android build, for in-app native updates. */
export type AppRelease = {
  versionCode: number;
  versionName: string;
  /** HTTPS link to the signed APK */
  apkUrl: string;
  /** SHA-256 of the APK, hex. The app refuses a download that doesn't match. */
  sha256: string;
  sizeBytes?: number;
  /** Builds older than this must update before they can be used (security fixes). */
  minVersionCode: number;
  notes?: string;
};

export type TxQuery = {
  from: Date;
  to: Date;
  type?: TxType | 'all';
  search?: string;
  limit?: number;
};

export type ApiErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'UNAUTHENTICATED'
  | 'PLAYER_NOT_FOUND'
  | 'PLAYER_BLOCKED'
  | 'INSUFFICIENT_BALANCE'
  | 'DAILY_LIMIT'
  | 'PLAYER_PLAYED'
  | 'CANCEL_EXPIRED'
  | 'NOT_CANCELLABLE'
  | 'WRONG_PIN'
  | 'CODE_INVALID'
  | 'NOT_MASTER'
  | 'NETWORK'
  | 'UNKNOWN';

export class ApiError extends Error {
  code: ApiErrorCode;
  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
  }
}

export interface MybetCashApi {
  login(username: string, password: string): Promise<{ token: string; agent: Agent }>;
  me(): Promise<Agent>;
  logout(): Promise<void>;
  getWallet(): Promise<Wallet>;
  getTransactions(q: TxQuery): Promise<Transaction[]>;
  lookupPlayer(gameId: string): Promise<Player>;
  /** pin is only sent when the agent turned on "PIN for deposits" in Settings */
  deposit(input: { gameId: string; amount: number; bankRef?: string; pin?: string; idempotencyKey: string }): Promise<Receipt>;
  /**
   * Cancels a deposit within 3 minutes, only if the player hasn't played with it yet.
   * The MBC goes back to the agent's EPOS. Errors: PLAYER_PLAYED, CANCEL_EXPIRED, NOT_CANCELLABLE.
   */
  cancelDeposit(input: { transactionId: string; idempotencyKey: string }): Promise<{ transaction: Transaction; balanceAfter: number }>;
  getPendingWithdrawals(): Promise<PendingWithdrawal[]>;
  lookupWithdrawal(code: string): Promise<Withdrawal>;
  payout(input: { code: string; transferRef?: string; pin: string; idempotencyKey: string }): Promise<Receipt>;
  sendToWm(input: { amount: number; pin: string; idempotencyKey: string }): Promise<Receipt>;
  /** Did this money action reach the server? Looked up by the Idempotency-Key it was sent with. */
  getOperation(idempotencyKey: string): Promise<OperationStatus>;
  registerPush(reg: PushRegistration): Promise<void>;
  unregisterPush(token: string): Promise<void>;
  /** Public: works without login, so even a signed-out app can update. */
  getLatestRelease(): Promise<AppRelease>;
  getNotifications(q: { from: Date; to: Date }): Promise<AppNotification[]>;
  getUnreadCount(): Promise<number>;
  markNotificationsRead(ids: string[] | 'all'): Promise<void>;
  verifyPin(pin: string): Promise<void>;
  changePin(current: string, next: string): Promise<void>;
}
