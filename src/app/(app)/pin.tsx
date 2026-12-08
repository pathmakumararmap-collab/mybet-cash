import * as LocalAuthentication from 'expo-local-authentication';
import { Redirect, router } from 'expo-router';
import { Fingerprint, Lock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { api, ApiError, Receipt } from '@/api';
import { Keypad } from '@/components/Keypad';
import { Header, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { notify } from '@/lib/dialog';
import { money } from '@/lib/format';
import { getSavedPin } from '@/lib/secure';
import { beginChecking } from '@/store/pending';
import { useFlow, useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useColors } from '@/theme/colors';

export default function Pin() {
  const c = useColors();
  const t = useT();
  const draft = useFlow((s) => s.draft);
  const setReceipt = useFlow((s) => s.setReceipt);
  const refreshWallet = useSession((s) => s.refreshWallet);
  const agent = useSession((s) => s.agent);
  const isSub = agent?.role === 'sub';
  const biometrics = useSettings((s) => s.biometrics);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canFinger, setCanFinger] = useState(false);

  useEffect(() => {
    if (!biometrics) return;
    (async () => {
      const [hw, enrolled, saved] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        getSavedPin(),
      ]);
      setCanFinger(hw && enrolled && !!saved);
    })().catch(() => setCanFinger(false));
  }, [biometrics]);

  if (!draft) return <Redirect href="/home" />;

  const summary =
    draft.kind === 'deposit'
      ? t('pin_deposit', { amount: money(draft.amount), name: draft.player.name, id: draft.player.gameId })
      : draft.kind === 'payout'
        ? t('pin_payout', { amount: money(draft.withdrawal.amount), name: draft.withdrawal.playerName, id: draft.withdrawal.gameId })
        : t('pin_wm', { amount: money(draft.amount) });

  const submit = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      let receipt: Receipt;
      if (draft.kind === 'deposit') {
        receipt = await api.deposit({ gameId: draft.player.gameId, amount: draft.amount, bankRef: draft.bankRef, pin: value, idempotencyKey: draft.key });
      } else if (draft.kind === 'payout') {
        receipt = await api.payout({ code: draft.withdrawal.code, transferRef: draft.transferRef, pin: value, idempotencyKey: draft.key });
      } else {
        receipt = await api.sendToWm({ amount: draft.amount, pin: value, idempotencyKey: draft.key });
      }
      setReceipt(receipt);
      refreshWallet().catch(() => {});
      // The draft is cleared by the success screen, so this screen never flashes a redirect.
      router.replace('/success');
    } catch (e) {
      setPin('');
      if (e instanceof ApiError && e.code === 'WRONG_PIN') {
        setError(t('wrong_pin'));
      } else if (e instanceof ApiError && e.code === 'NETWORK' && agent) {
        // No answer: it may or may not have gone through. Ask the server instead of guessing.
        beginChecking(draft, agent.eposId);
      } else {
        notify(t('error_title'), errorMessage(t, e));
        router.back();
      }
    } finally {
      setBusy(false);
    }
  };

  const type = (d: string) => {
    if (busy) return;
    setError(null);
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) submit(next);
  };

  const unlockWithFingerprint = async () => {
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: t('fingerprint_prompt') });
    if (!res.success) return;
    const saved = await getSavedPin();
    if (saved) submit(saved);
  };

  return (
    <Screen>
      <Header title={t('confirm_title')} back />
      <View style={styles.center}>
        <View style={[styles.lock, { backgroundColor: c.brandSoft }]}>
          <Lock size={26} color={c.brandText} strokeWidth={2} />
        </View>
        <Txt w="b" size={18} style={{ marginTop: 4 }}>
          {t('enter_pin')}
        </Txt>
        <Txt size={14} muted center style={{ lineHeight: 22 }}>
          {summary}
        </Txt>
        <View style={styles.dots} accessible accessibilityLabel={t('pin_digits', { n: pin.length })}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i < pin.length ? { backgroundColor: c.brand, borderColor: c.brand } : { borderColor: c.muted },
                !!error && { borderColor: c.red },
              ]}
            />
          ))}
        </View>
        <View style={{ minHeight: 44, justifyContent: 'center' }}>
          {busy ? (
            <ActivityIndicator color={c.brandText} />
          ) : error ? (
            <Txt size={13} color={c.red} accessibilityLiveRegion="assertive">
              {error}
            </Txt>
          ) : (
            <Txt w="b" size={13} color={c.brandText} onPress={() => notify(t('forgot_pin'), isSub ? t('forgot_pin_sub') : t('forgot_pin_msg'))}>
              {t('forgot_pin')}
            </Txt>
          )}
        </View>
      </View>
      <View style={styles.bottom}>
        <Keypad
          onDigit={type}
          onDelete={() => setPin((p) => p.slice(0, -1))}
          extra={
            canFinger
              ? { label: t('use_fingerprint'), icon: <Fingerprint size={28} color={c.brandText} strokeWidth={1.7} />, onPress: unlockWithFingerprint }
              : undefined
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 28 },
  lock: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 18, marginTop: 14 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  bottom: { padding: 16, paddingBottom: 12 },
});
