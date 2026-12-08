import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api';
import { TxIcon } from '@/components/TxRow';
import { Badge, Button, Card, Header, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { money, newKey, time } from '@/lib/format';
import { go } from '@/lib/nav';
import { useFlow, useSession } from '@/store/session';
import { useColors, useFontSet } from '@/theme/colors';

export default function PayoutCode() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const setDraft = useFlow((s) => s.setDraft);
  const pending = useFlow((s) => s.pending);
  const setPending = useFlow((s) => s.setPending);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSub = useSession((s) => s.agent?.role === 'sub');

  useFocusEffect(
    useCallback(() => {
      api.getPendingWithdrawals().then(setPending).catch(() => {});
    }, [setPending]),
  );

  const next = async () => {
    setBusy(true);
    setError(null);
    try {
      const withdrawal = await api.lookupWithdrawal(code);
      setDraft({ kind: 'payout', withdrawal, key: newKey() });
      go('/payout/confirm');
    } catch (e) {
      // Big withdrawals from a sub agent's players go to the master's address, so their codes
      // don't work here; say so instead of just "not valid".
      setError(isSub && e instanceof ApiError && e.code === 'CODE_INVALID' ? t('err_code_sub') : errorMessage(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title={t('payout_title')} subtitle={t('step', { n: 1 })} close />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Card style={styles.codeCard}>
            <Txt w="s" size={15} nativeID="lbl-code">
              {t('enter_code')}
            </Txt>
            <TextInput
              accessibilityLabelledBy="lbl-code"
              value={code}
              onChangeText={(v) => {
                setError(null);
                setCode(v.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 8));
              }}
              placeholder="A5BC"
              placeholderTextColor={c.border}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
              onSubmitEditing={() => code.length >= 4 && next()}
              style={[styles.codeInput, { color: c.text, fontFamily: f.x }]}
            />
            <Txt size={12} color={error ? c.red : c.muted} center accessibilityLiveRegion="polite">
              {error ?? t('code_help')}
            </Txt>
          </Card>

          <Button title={t('next')} onPress={next} loading={busy} disabled={code.length < 4} />

          <View style={styles.listHead}>
            <Txt w="b" size={16} accessibilityRole="header">
              {t('requests_to_address')}
            </Txt>
            {pending.length ? <Badge label={t('waiting', { n: pending.length })} /> : null}
          </View>
          {pending.length === 0 ? (
            <Txt muted>{t('no_requests')}</Txt>
          ) : (
            pending.map((w) => (
              <View key={w.id} style={[styles.row, { backgroundColor: c.card }]} accessible>
                <TxIcon type="withdrawal" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt w="s" size={15}>
                    {w.playerName}
                  </Txt>
                  <Txt size={12} muted tabular>
                    {t('tx_player', { id: w.gameId })}
                  </Txt>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Txt w="b" size={15} tabular>
                    {money(w.amount)}
                  </Txt>
                  <Txt size={12} muted>
                    {t('requested_at', { time: time(w.requestedAt) })}
                  </Txt>
                </View>
              </View>
            ))
          )}
          <Txt size={12} muted style={{ lineHeight: 20 }}>
            {t('code_hidden')}
          </Txt>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  codeCard: { alignItems: 'center', gap: 8, paddingVertical: 26 },
  codeInput: { alignSelf: 'stretch', minWidth: 0, textAlign: 'center', fontSize: 40, letterSpacing: 6, padding: 0 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 14 },
});
