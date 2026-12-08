import { Redirect } from 'expo-router';
import { Check, Share2, Timer } from 'lucide-react-native';
import { ScrollView, Share, StyleSheet, View } from 'react-native';

import { Button, Card, InfoRow, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { dateTime, money } from '@/lib/format';
import { goHome } from '@/lib/nav';
import { useFlow, useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

export default function Success() {
  const c = useColors();
  const t = useT();
  const receipt = useFlow((s) => s.receipt);
  const setDraft = useFlow((s) => s.setDraft);
  const agent = useSession((s) => s.agent);

  if (!receipt) return <Redirect href="/home" />;

  const title = receipt.kind === 'deposit' ? t('deposit_ok') : receipt.kind === 'payout' ? t('payout_ok') : t('wm_ok');
  const rows: [string, string][] = [
    [t('tx_no'), receipt.transactionId],
    [t('date'), dateTime(receipt.createdAt)],
    [t('agent_epos'), agent?.eposId ?? ''],
  ];
  if (receipt.reference) rows.push([t('reference'), receipt.reference]);
  rows.push([t('epos_balance'), `${money(receipt.balanceAfter)} ${t('mbc')}`]);

  const share = () => {
    const lines = [
      t('receipt_title'),
      title,
      `${money(receipt.amount)} ${t('mbc')}`,
      receipt.playerName ? `${receipt.playerName} · ${t('game_id', { id: receipt.gameId ?? '' })}` : '',
      `${t('tx_no')}: ${receipt.transactionId}`,
      `${t('date')}: ${dateTime(receipt.createdAt)}`,
      `${t('agent_epos')}: ${agent?.eposId ?? ''}`,
      receipt.reference ? `${t('reference')}: ${receipt.reference}` : '',
    ].filter(Boolean);
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const done = () => {
    setDraft(null);
    goHome();
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.check, { backgroundColor: c.green }]}>
          <Check size={36} color="#FFFFFF" strokeWidth={2.4} />
        </View>
        <Txt w="b" size={20} style={{ marginTop: 10 }} accessibilityRole="header">
          {title}
        </Txt>
        <Txt w="x" size={30} tabular style={{ letterSpacing: -0.5 }}>
          {money(receipt.amount)}{' '}
          <Txt w="b" size={16} muted>
            {t('mbc')}
          </Txt>
        </Txt>
        {receipt.playerName ? (
          <Txt muted tabular>
            {receipt.playerName} · {t('game_id', { id: receipt.gameId ?? '' })}
          </Txt>
        ) : null}
        <Card style={styles.receipt}>
          {rows.map(([label, value], i) => (
            <InfoRow key={label} label={label} value={value} last={i === rows.length - 1} />
          ))}
        </Card>
        {receipt.kind === 'deposit' ? (
          <View style={[styles.hint, { backgroundColor: c.amberSoft }]}>
            <Timer size={18} color={c.amber} strokeWidth={2.2} />
            <Txt size={12} color={c.amber} style={{ flex: 1, lineHeight: 17 }}>
              {t('cancel_hint_success')}
            </Txt>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button variant="outline" title={t('share_receipt')} icon={<Share2 size={20} color={c.brandText} />} onPress={share} />
        <Button title={t('done')} onPress={done} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, paddingTop: 48, alignItems: 'center', gap: 10 },
  check: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  receipt: { alignSelf: 'stretch', marginTop: 18, paddingVertical: 4 },
  footer: { padding: 16, gap: 10 },
  hint: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 12 },
});
