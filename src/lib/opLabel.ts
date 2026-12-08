import type { T } from '@/i18n';
import type { PendingOp } from '@/store/pending';

/** "Deposit", "Pay out" or "Send to WM", for the checking screen and the Home banner. */
export function kindLabel(t: T, kind: PendingOp['kind']) {
  return kind === 'deposit' ? t('k_deposit') : kind === 'payout' ? t('k_payout') : t('k_to_wm');
}
