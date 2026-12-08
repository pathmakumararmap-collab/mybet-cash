import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Header, IconButton, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { formatAmountInput, parseAmount, whole } from '@/lib/format';
import { DEFAULT_QUICK_AMOUNTS, useSettings } from '@/store/settings';
import { useColors, useFontSet } from '@/theme/colors';

const MAX = 6;

export default function QuickAmounts() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const amounts = useSettings((s) => s.quickAmounts);
  const setAmounts = useSettings((s) => s.setQuickAmounts);
  const [text, setText] = useState('');

  const value = Math.round(parseAmount(text));
  const canAdd = value > 0 && !amounts.includes(value) && amounts.length < MAX;

  const add = () => {
    if (!canAdd) return;
    setAmounts([...amounts, value].sort((a, b) => a - b));
    setText('');
  };

  return (
    <Screen>
      <Header title={t('quick_title')} back />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Txt muted style={{ lineHeight: 21 }}>
          {t('quick_help')}
        </Txt>
        <Card style={{ paddingVertical: 4 }}>
          {amounts.map((a, i) => (
            <View key={a} style={[styles.row, i < amounts.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}>
              <Txt w="b" size={16} tabular style={{ flex: 1 }}>
                {whole(a)}
              </Txt>
              <IconButton label={t('remove', { amount: whole(a) })} onPress={() => setAmounts(amounts.filter((x) => x !== a))}>
                <X size={20} color={c.muted} />
              </IconButton>
            </View>
          ))}
        </Card>
        {amounts.length < MAX ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              accessibilityLabel={t('quick_ph')}
              value={text}
              onChangeText={(v) => setText(formatAmountInput(v.replace(/\./g, '')))}
              placeholder={t('quick_ph')}
              placeholderTextColor={c.muted}
              keyboardType="number-pad"
              onSubmitEditing={add}
              style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text, fontFamily: f.b }]}
            />
            <Button title={t('add')} onPress={add} disabled={!canAdd} style={{ paddingHorizontal: 22 }} />
          </View>
        ) : null}
        <Button variant="outline" title={t('reset')} onPress={() => setAmounts(DEFAULT_QUICK_AMOUNTS)} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  input: { flex: 1, height: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontSize: 15 },
});
