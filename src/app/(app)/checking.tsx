import { Redirect, router } from 'expo-router';
import { CircleX, RefreshCw, WifiOff } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { Button, Card, InfoRow, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { dateTime, money } from '@/lib/format';
import { goHome } from '@/lib/nav';
import { kindLabel } from '@/lib/opLabel';
import { PendingOp, usePending } from '@/store/pending';
import { useFlow, useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

type Phase = 'checking' | 'offline' | 'failed';

/** Where "Try again" goes back to, for each kind of action. */
const RETRY: Record<PendingOp['kind'], '/deposit/amount' | '/payout/confirm' | '/send-to-wm'> = {
  deposit: '/deposit/amount',
  payout: '/payout/confirm',
  to_wm: '/send-to-wm',
};

/**
 * Shown when a money action got no answer. Asks the server (by Idempotency-Key) until it knows:
 * done → receipt, not found → "didn't go through". The agent can't repeat the action meanwhile,
 * so the same deposit can never be sent twice.
 */
export default function Checking() {
  const c = useColors();
  const t = useT();
  const op = usePending((s) => s.op);
  const setOp = usePending((s) => s.setOp);
  const draft = useFlow((s) => s.draft);
  const setDraft = useFlow((s) => s.setDraft);
  const setReceipt = useFlow((s) => s.setReceipt);
  const refreshWallet = useSession((s) => s.refreshWallet);
  const [phase, setPhase] = useState<Phase>('checking');
  const [failed, setFailed] = useState<PendingOp | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!op) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 2000;
    const run = async () => {
      try {
        const r = await api.getOperation(op.key);
        if (!alive) return;
        if (r.status === 'done') {
          setOp(null);
          setReceipt(r.receipt);
          refreshWallet().catch(() => {});
          router.replace('/success');
          return;
        }
        if (r.status === 'not_found') {
          setFailed(op);
          setOp(null);
          setPhase('failed');
          return;
        }
        setPhase('checking');
      } catch {
        if (!alive) return;
        setPhase('offline');
      }
      // Still unknown: ask again, waiting a little longer each time (2 s, 4 s, 8 s, then every 15 s).
      timer = setTimeout(run, delay);
      delay = Math.min(delay * 2, 15_000);
    };
    run();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [op, round, setOp, setReceipt, refreshWallet]);

  const shown = op ?? failed;
  if (!shown) return <Redirect href="/home" />;

  const label = kindLabel(t, shown.kind);
  const canRetry = phase === 'failed' && draft?.key === shown.key;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <View
          style={[
            styles.icon,
            { backgroundColor: phase === 'failed' ? c.redSoft : phase === 'offline' ? c.amberSoft : c.brandSoft },
          ]}
        >
          {phase === 'failed' ? (
            <CircleX size={34} color={c.red} strokeWidth={2} />
          ) : phase === 'offline' ? (
            <WifiOff size={30} color={c.amber} strokeWidth={2} />
          ) : (
            <ActivityIndicator size="large" color={c.brandText} />
          )}
        </View>
        <Txt w="b" size={20} center accessibilityRole="header" accessibilityLiveRegion="polite">
          {phase === 'failed' ? t('failed_title') : phase === 'offline' ? t('offline_title') : t('checking_title')}
        </Txt>
        <Txt muted center style={{ lineHeight: 21 }}>
          {phase === 'failed' ? t('failed_body') : phase === 'offline' ? t('offline_body') : t('checking_body', { kind: label })}
        </Txt>

        <Card style={styles.card}>
          <InfoRow label={t('transaction')} value={label} />
          {shown.playerName ? <InfoRow label={t('player')} value={`${shown.playerName} · ${shown.gameId}`} /> : null}
          <InfoRow label={t('amount')} value={`${money(shown.amount)} ${t('mbc')}`} />
          <InfoRow label={t('sent_at')} value={dateTime(shown.startedAt)} last />
        </Card>

        {phase !== 'failed' ? (
          <Txt size={12} color={c.amber} center style={{ lineHeight: 18 }}>
            {t('dont_repeat', { kind: label })}
          </Txt>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {phase === 'offline' ? (
          <Button
            variant="outline"
            title={t('check_now')}
            icon={<RefreshCw size={18} color={c.brandText} />}
            onPress={() => {
              setPhase('checking');
              setRound((r) => r + 1);
            }}
          />
        ) : null}
        {canRetry ? <Button title={t('try_again')} onPress={() => router.dismissTo(RETRY[shown.kind])} /> : null}
        <Button
          variant={canRetry || phase === 'offline' ? 'outline' : 'primary'}
          title={t('go_home')}
          onPress={() => {
            if (phase === 'failed') setDraft(null);
            goHome();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 56, alignItems: 'center', gap: 12 },
  icon: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  card: { alignSelf: 'stretch', marginTop: 12, paddingVertical: 4 },
  footer: { padding: 16, gap: 10 },
});
