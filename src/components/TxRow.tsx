import { CirclePlus, Download, SquareArrowOutUpRight, Timer, Upload } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Transaction } from '@/api';
import { useT } from '@/i18n';
import { mmss, useSecondsLeft } from '@/lib/countdown';
import { dateTime, shortNo, signedMoney } from '@/lib/format';
import { useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

import { Txt } from './ui';

export function TxIcon({ type, size = 42 }: { type: Transaction['type']; size?: number }) {
  const c = useColors();
  const map = {
    deposit: [c.greenSoft, c.green, Download],
    withdrawal: [c.redSoft, c.red, Upload],
    topup: [c.brandSoft, c.brandText, CirclePlus],
    to_wm: [c.amberSoft, c.amber, SquareArrowOutUpRight],
  } as const;
  const [bg, fg, Icon] = map[type];
  return (
    <View style={[styles.icon, { width: size, height: size, backgroundColor: bg }]}>
      <Icon size={size / 2} color={fg} strokeWidth={2} />
    </View>
  );
}

/** One transaction in a list. With onPress it opens the "Transaction details" sheet. */
export function TxRow({ tx, onPress }: { tx: Transaction; onPress?: (tx: Transaction) => void }) {
  const c = useColors();
  const t = useT();
  const cancelled = tx.status === 'cancelled';
  const isSub = useSession((s) => s.agent?.role === 'sub');
  const sub =
    tx.type === 'topup' ? (isSub ? t('tx_topup_sub') : t('tx_topup')) : tx.type === 'to_wm' ? t('tx_to_wm') : t('tx_player', { id: tx.gameId ?? '' });
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress ? () => onPress(tx) : undefined}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: c.card }, pressed && { opacity: 0.7 }]}
    >
      <TxIcon type={tx.type} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={styles.titleRow}>
          <Txt w="s" size={15}>
            {shortNo(tx.id)}
          </Txt>
          {cancelled ? (
            <Txt w="s" size={11} color={c.red} style={[styles.cancelled, { backgroundColor: c.redSoft }]}>
              {t('cancelled')}
            </Txt>
          ) : (
            <CancelBubble until={tx.cancelUntil} />
          )}
        </View>
        <Txt size={12} muted tabular numberOfLines={1}>
          {sub}
        </Txt>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Txt w="b" size={15} tabular color={cancelled ? c.muted : undefined} style={cancelled && { textDecorationLine: 'line-through' }}>
          {signedMoney(tx.amount)}
        </Txt>
        <Txt size={12} muted tabular>
          {dateTime(tx.createdAt)}
        </Txt>
      </View>
    </Pressable>
  );
}

/** Countdown pill on a deposit that can still be cancelled. Disappears at 0:00. */
export function CancelBubble({ until }: { until?: number }) {
  const c = useColors();
  const t = useT();
  const left = useSecondsLeft(until);
  if (left <= 0) return null;
  return (
    <View
      style={[styles.bubble, { backgroundColor: c.amberSoft }]}
      accessible
      accessibilityLabel={t('cancel_bubble', { time: mmss(left) })}
    >
      <Timer size={12} color={c.amber} strokeWidth={2.4} />
      <Txt w="b" size={11} color={c.amber} tabular>
        {mmss(left)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cancelled: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999, overflow: 'hidden' },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
});
