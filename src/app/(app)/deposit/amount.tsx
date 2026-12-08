import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { api, ApiError } from '@/api';
import { Avatar, Badge, Button, Card, Chip, Header, InfoRow, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { notify } from '@/lib/dialog';
import { formatAmountInput, money, parseAmount, whole } from '@/lib/format';
import { go } from '@/lib/nav';
import { beginChecking } from '@/store/pending';
import { useFlow, useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useColors, useFontSet } from '@/theme/colors';

export default function DepositAmount() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const draft = useFlow((s) => s.draft);
  const setDraft = useFlow((s) => s.setDraft);
  const setReceipt = useFlow((s) => s.setReceipt);
  const wallet = useSession((s) => s.wallet);
  const refreshWallet = useSession((s) => s.refreshWallet);
  const agent = useSession((s) => s.agent);
  const quick = useSettings((s) => s.quickAmounts);
  const pinOn = useSettings((s) => s.depositPin);
  // Coming back via "Try again" keeps what was typed before.
  const [text, setText] = useState(() =>
    draft?.kind === 'deposit' && draft.amount > 0 ? formatAmountInput(String(draft.amount)) : '',
  );
  const [bankRef, setBankRef] = useState(() => (draft?.kind === 'deposit' ? (draft.bankRef ?? '') : ''));
  const [busy, setBusy] = useState(false);

  if (!draft || draft.kind !== 'deposit') return <Redirect href="/deposit" />;
  const { player } = draft;

  const amount = parseAmount(text);
  const balance = wallet?.balance ?? 0;
  const limit = wallet?.dailyLimit ?? null;
  const remaining = limit === null ? Infinity : Math.max(0, limit - (wallet?.usedDepositToday ?? 0));
  const valid = amount > 0;
  const error = !text
    ? null
    : !valid
      ? t('err_amount')
      : amount > balance
        ? t('err_balance')
        : amount > remaining
          ? t('err_limit')
          : null;

  const submit = async () => {
    if (busy) return;
    const ref = bankRef.trim() || undefined;
    setDraft({ ...draft, amount, bankRef: ref });
    // PIN for deposits is a setting (off by default). When it is off the deposit goes straight through.
    if (pinOn) return go('/pin');
    setBusy(true);
    try {
      const receipt = await api.deposit({ gameId: player.gameId, amount, bankRef: ref, idempotencyKey: draft.key });
      setReceipt(receipt);
      refreshWallet().catch(() => {});
      router.replace('/success');
    } catch (e) {
      // No answer: it may or may not have gone through. Ask the server instead of guessing.
      if (e instanceof ApiError && e.code === 'NETWORK' && agent) return beginChecking({ ...draft, amount, bankRef: ref }, agent.eposId);
      notify(t('error_title'), errorMessage(t, e));
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title={t('deposit')} subtitle={t('step', { n: 2 })} back close />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Card style={styles.player}>
            <Avatar name={player.name} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt w="b" size={16}>
                {player.name}
              </Txt>
              <Txt size={13} muted tabular>
                {t('game_id', { id: player.gameId })}
              </Txt>
            </View>
            <Badge label={t('active')} tone="green" />
          </Card>

          <Card style={{ gap: 6 }}>
            <Txt w="s" size={13} muted nativeID="lbl-amount">
              {t('amount')}
            </Txt>
            <View style={[styles.amountRow, { borderBottomColor: error ? c.red : c.brand }]}>
              <TextInput
                accessibilityLabelledBy="lbl-amount"
                value={text}
                onChangeText={(v) => setText(formatAmountInput(v))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={c.border}
                autoFocus
                style={[styles.amountInput, { color: c.text, fontFamily: f.x }]}
              />
              <Txt w="b" size={16} muted>
                {t('mbc')}
              </Txt>
            </View>
            {error ? (
              <Txt size={12} color={c.red} accessibilityLiveRegion="polite">
                {error}
              </Txt>
            ) : null}
          </Card>

          <View style={styles.chips}>
            {quick.map((q) => (
              <Chip key={q} label={whole(q)} selected={amount === q} onPress={() => setText(whole(q))} />
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Txt w="s" size={13} nativeID="lbl-ref">
              {t('bank_ref')}
            </Txt>
            <TextInput
              accessibilityLabelledBy="lbl-ref"
              value={bankRef}
              onChangeText={setBankRef}
              placeholder={t('bank_ref_ph')}
              placeholderTextColor={c.muted}
              autoCapitalize="characters"
              style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text, fontFamily: f.r }]}
            />
          </View>

          <Card style={{ paddingVertical: 4 }}>
            <InfoRow
              label={t('balance_after')}
              value={`${money(balance - (valid ? amount : 0))} ${t('mbc')}`}
              last={limit === null}
            />
            {limit !== null ? (
              <InfoRow label={t('limit_remaining')} value={`${whole(remaining - (valid ? amount : 0))} ${t('mbc')}`} last />
            ) : null}
          </Card>
        </ScrollView>
        <View style={styles.footer}>
          <Button
            title={t('deposit_btn', { amount: valid ? money(amount, amount % 1 ? 2 : 0) : '0' })}
            onPress={submit}
            loading={busy}
            disabled={!valid || !!error}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 2, paddingBottom: 4 },
  amountInput: { flex: 1, minWidth: 0, fontSize: 32, padding: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontSize: 14 },
  footer: { padding: 16, paddingTop: 8 },
});
