import { Redirect } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, Button, Card, Header, InfoRow, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { dateTime, money } from '@/lib/format';
import { go } from '@/lib/nav';
import { useFlow, useSession } from '@/store/session';
import { useColors, useFontSet } from '@/theme/colors';

export default function PayoutConfirm() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const draft = useFlow((s) => s.draft);
  const setDraft = useFlow((s) => s.setDraft);
  const wallet = useSession((s) => s.wallet);
  const [ref, setRef] = useState('');

  if (!draft || draft.kind !== 'payout') return <Redirect href="/payout" />;
  const w = draft.withdrawal;

  const confirm = () => {
    setDraft({ ...draft, transferRef: ref.trim() || undefined });
    go('/pin');
  };

  return (
    <Screen>
      <Header title={t('payout_title')} subtitle={t('step', { n: 2 })} back close />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.statusRow}>
            <View style={[styles.valid, { backgroundColor: c.greenSoft }]}>
              <Check size={14} color={c.greenStrong} strokeWidth={2.6} />
              <Txt w="b" size={12} color={c.greenStrong}>
                {t('valid_code')}
              </Txt>
            </View>
            <Txt size={12} muted tabular>
              {t('expires', { time: dateTime(w.expiresAt) })}
            </Txt>
          </View>

          <Card style={styles.player}>
            <Avatar name={w.playerName} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt w="b" size={16}>
                {w.playerName}
              </Txt>
              <Txt size={13} muted tabular>
                {t('game_id', { id: w.gameId })}
              </Txt>
            </View>
          </Card>

          <Card style={{ gap: 4, paddingVertical: 18 }}>
            <Txt w="s" size={13} muted>
              {t('pay_player')}
            </Txt>
            <Txt w="x" size={32} tabular style={{ letterSpacing: -0.5 }}>
              {money(w.amount)}{' '}
              <Txt w="b" size={16} muted>
                {t('mbc')}
              </Txt>
            </Txt>
            <Txt size={12} muted>
              {t('pay_hint')}
            </Txt>
          </Card>

          <Card style={{ paddingVertical: 4 }}>
            <InfoRow label={t('request_no')} value={w.id} />
            <InfoRow label={t('requested')} value={dateTime(w.requestedAt)} />
            <InfoRow label={t('code')} value={w.code} />
            <InfoRow label={t('balance_after')} value={`${money((wallet?.balance ?? 0) + w.amount)} ${t('mbc')}`} last />
          </Card>

          <View style={{ gap: 8 }}>
            <Txt w="s" size={13} nativeID="lbl-tref">
              {t('transfer_ref')}
            </Txt>
            <TextInput
              accessibilityLabelledBy="lbl-tref"
              value={ref}
              onChangeText={setRef}
              placeholder={t('transfer_ref_ph')}
              placeholderTextColor={c.muted}
              autoCapitalize="characters"
              style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text, fontFamily: f.r }]}
            />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button title={t('confirm_payout')} onPress={confirm} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  valid: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  input: { height: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontSize: 14 },
  footer: { padding: 16, paddingTop: 8 },
});
