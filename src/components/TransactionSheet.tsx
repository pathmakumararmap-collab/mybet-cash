import * as Clipboard from 'expo-clipboard';
import { Check, Copy } from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, ApiError, Transaction } from '@/api';
import { errorMessage, useT } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { useSecondsLeft } from '@/lib/countdown';
import { ask, notify } from '@/lib/dialog';
import { date, money, signedMoney, time } from '@/lib/format';
import { useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

import { Sheet } from './Sheet';
import { CancelBubble, TxIcon } from './TxRow';
import { Button, IconButton, Txt } from './ui';

/** Errors meaning the cancel option is gone for good, so the timer bubble is removed. */
const GONE = ['PLAYER_PLAYED', 'CANCEL_EXPIRED', 'NOT_CANCELLABLE'];

const TYPE_LABEL: Record<Transaction['type'], StringKey> = {
  deposit: 'ty_deposit',
  withdrawal: 'ty_withdrawal',
  topup: 'ty_topup',
  to_wm: 'ty_to_wm',
};

type Props = {
  tx: Transaction | null;
  onClose: () => void;
  /** Called with the updated transaction after a cancel (or when it turns out it can't be cancelled). */
  onChanged?: (tx: Transaction) => void;
};

/** "Transaction details" bottom sheet. Opens when a transaction row is tapped. */
export function TransactionSheet({ tx, onClose, onChanged }: Props) {
  const c = useColors();
  const t = useT();
  const agent = useSession((s) => s.agent);
  const refreshWallet = useSession((s) => s.refreshWallet);
  const [copied, setCopied] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Keep the last transaction while the sheet slides away, so it doesn't go blank mid-animation.
  const [shown, setShown] = useState<Transaction | null>(tx);
  if (tx && tx !== shown) setShown(tx);
  const x = tx ?? shown;

  const copy = async (id: string) => {
    await Clipboard.setStringAsync(id);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  const ok = x?.status !== 'cancelled';
  const amountColor = !ok ? c.muted : (x?.amount ?? 0) >= 0 ? c.greenStrong : c.red;
  const cancelLeft = useSecondsLeft(x?.type === 'deposit' && ok ? x.cancelUntil : undefined);

  const cancel = async () => {
    if (!x || cancelling) return;
    const sure = await ask(
      t('cancel_q_title'),
      t('cancel_q_msg', { amount: money(x.amount), id: x.gameId ?? '' }),
      t('yes_cancel'),
      t('keep_it'),
    );
    if (!sure) return;
    setCancelling(true);
    try {
      // One key per deposit: a deposit can only be cancelled once, so retries are always safe.
      const r = await api.cancelDeposit({ transactionId: x.id, idempotencyKey: `cancel-${x.id}` });
      onChanged?.(r.transaction);
      refreshWallet().catch(() => {});
      notify(t('cancel_done_title'), t('cancel_done_msg', { amount: money(x.amount) }));
    } catch (e) {
      const gone = e instanceof ApiError && GONE.includes(e.code);
      notify(gone ? t('cancel_failed_title') : t('error_title'), errorMessage(t, e));
      if (gone) onChanged?.({ ...x, cancelSecondsLeft: undefined, cancelUntil: undefined });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Sheet visible={!!tx} onClose={onClose} title={t('tx_details')}>
      {x ? (
        <View style={{ gap: 4 }}>
          <View style={styles.head}>
            <TxIcon type={x.type} size={48} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt w="b" size={18} tabular selectable>
                №{x.id}
              </Txt>
              <Txt size={13} muted tabular>
                {date(x.createdAt)} / {time(x.createdAt)}
              </Txt>
            </View>
            <IconButton label={t('copy_tx_no')} onPress={() => copy(x.id)} style={{ backgroundColor: c.bg }}>
              {copied === x.id ? <Check size={20} color={c.greenStrong} strokeWidth={2.2} /> : <Copy size={20} color={c.text} strokeWidth={1.9} />}
            </IconButton>
          </View>

          <Dashes />
          <Row label={t('status')}>
            <View style={styles.status}>
              <View style={[styles.dot, { backgroundColor: ok ? c.green : c.red }]} />
              <Txt w="b" size={14} color={ok ? c.greenStrong : c.red}>
                {ok ? t('st_success') : t('st_cancelled')}
              </Txt>
            </View>
          </Row>
          <Row label={t('transaction')} value={x.type === 'topup' && agent?.role === 'sub' ? t('ty_topup_sub') : t(TYPE_LABEL[x.type])} />
          {x.gameId ? <Row label={t('player_game_id')} value={x.gameId} /> : null}
          {x.reference ? <Row label={t('reference')} value={x.reference} /> : null}

          <Dashes />
          <Row label={t('cashier')} value={agent?.name ?? '—'} />
          <Row label={t('epos_id')} value={agent?.eposId ?? '—'} />

          <Dashes />
          <View style={styles.amount}>
            <Txt w="s" size={14} muted>
              {t('amount')}
            </Txt>
            {/* Two texts side by side: a strike-through on the number must not cross "MBC" too. */}
            <View style={styles.amountValue}>
              <Txt w="x" size={22} tabular color={amountColor} style={!ok && { textDecorationLine: 'line-through' }}>
                {signedMoney(x.amount)}
              </Txt>
              <Txt w="b" size={14} muted>
                {t('mbc')}
              </Txt>
            </View>
          </View>

          {cancelLeft > 0 || cancelling ? (
            <View style={[styles.cancelBox, { backgroundColor: c.bg }]}>
              <Txt size={12} muted style={{ lineHeight: 17 }}>
                {t('cancel_hint')}
              </Txt>
              <Button
                variant="danger"
                title={t('cancel_deposit')}
                icon={<CancelBubble until={x.cancelUntil} />}
                onPress={cancel}
                loading={cancelling}
              />
            </View>
          ) : null}

          <Button variant="outline" title={t('close')} onPress={onClose} style={{ marginTop: 10 }} />
        </View>
      ) : null}
    </Sheet>
  );
}

function Row({ label, value, children }: { label: string; value?: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Txt size={14} muted>
        {label}
      </Txt>
      {children ?? (
        <Txt w="s" size={14} tabular selectable style={{ flexShrink: 1, textAlign: 'right' }}>
          {value}
        </Txt>
      )}
    </View>
  );
}

/** Dashed line like a printed receipt. Built from small bars because a dashed border on one side doesn't draw on iOS. */
function Dashes() {
  const c = useColors();
  return (
    <View style={styles.dashes} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 70 }, (_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: c.border }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  row: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  amount: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  amountValue: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  cancelBox: { gap: 10, borderRadius: 14, padding: 12, marginTop: 6 },
  dashes: { flexDirection: 'row', gap: 4, height: 1.5, overflow: 'hidden', marginVertical: 8 },
  dash: { width: 7, height: 1.5, borderRadius: 1 },
});
