import { Redirect } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Chip, Header, InfoRow, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { formatAmountInput, money, newKey, parseAmount, whole } from '@/lib/format';
import { go } from '@/lib/nav';
import { useFlow, useSession } from '@/store/session';
import { useColors, useFontSet } from '@/theme/colors';

const QUICK = [10000, 25000, 50000];

export default function SendToWm() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const agent = useSession((s) => s.agent);
  const wallet = useSession((s) => s.wallet);
  const setDraft = useFlow((s) => s.setDraft);
  const [text, setText] = useState('');

  if (agent?.role !== 'master') return <Redirect href="/home" />;

  const balance = wallet?.balance ?? 0;
  const amount = parseAmount(text);
  const valid = amount > 0 && amount <= balance;
  const error = text && !valid ? (amount > balance ? t('err_balance') : t('err_amount')) : null;

  const send = () => {
    setDraft({ kind: 'to_wm', amount, key: newKey() });
    go('/pin');
  };

  return (
    <Screen>
      <Header title={t('wm_title')} subtitle={t('master_only')} back />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Card style={styles.route}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt w="b" size={11} muted style={{ letterSpacing: 0.4 }}>
                {t('from')}
              </Txt>
              <Txt w="b" size={15}>
                {t('your_epos')}
              </Txt>
              <Txt size={12} muted tabular>
                {money(balance)} {t('mbc')}
              </Txt>
            </View>
            <View style={[styles.arrow, { backgroundColor: c.amberSoft }]}>
              <ArrowRight size={20} color={c.amber} strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1, gap: 2, alignItems: 'flex-end' }}>
              <Txt w="b" size={11} muted style={{ letterSpacing: 0.4 }}>
                {t('to')}
              </Txt>
              <Txt w="b" size={15} style={{ textAlign: 'right' }}>
                {t('web_management')}
              </Txt>
              <Txt size={12} muted>
                {t('your_wm_wallet')}
              </Txt>
            </View>
          </Card>

          <Card style={{ gap: 6 }}>
            <Txt w="s" size={13} muted nativeID="lbl-wm-amount">
              {t('amount')}
            </Txt>
            <View style={[styles.amountRow, { borderBottomColor: error ? c.red : c.brand }]}>
              <TextInput
                accessibilityLabelledBy="lbl-wm-amount"
                value={text}
                onChangeText={(v) => setText(formatAmountInput(v))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={c.border}
                style={[styles.amountInput, { color: c.text, fontFamily: f.x }]}
              />
              <Txt w="b" size={16} muted>
                {t('mbc')}
              </Txt>
            </View>
            {error ? (
              <Txt size={12} color={c.red}>
                {error}
              </Txt>
            ) : null}
          </Card>

          <View style={styles.chips}>
            {QUICK.map((q) => (
              <Chip key={q} label={whole(q)} selected={amount === q} onPress={() => setText(whole(q))} />
            ))}
            <Chip label={t('all')} selected={amount === balance && balance > 0} onPress={() => setText(formatAmountInput(balance.toFixed(2)))} />
          </View>

          <Card style={{ paddingVertical: 4 }}>
            <InfoRow label={t('balance_after')} value={`${money(balance - (valid ? amount : 0))} ${t('mbc')}`} />
            <InfoRow label={t('commission')} value={t('none')} last />
          </Card>

          <Txt size={13} style={{ lineHeight: 22 }} muted>
            {t('wm_note')}
          </Txt>
        </ScrollView>
        <View style={{ padding: 16, paddingTop: 8 }}>
          <Button title={t('send_btn', { amount: valid ? money(amount, amount % 1 ? 2 : 0) : '0' })} onPress={send} disabled={!valid} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 2, paddingBottom: 4 },
  amountInput: { flex: 1, minWidth: 0, fontSize: 32, padding: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
