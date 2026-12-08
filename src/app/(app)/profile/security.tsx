import * as LocalAuthentication from 'expo-local-authentication';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { api } from '@/api';
import { Button, Card, Header, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { notify } from '@/lib/dialog';
import { savePin } from '@/lib/secure';
import { useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useColors, useFontSet } from '@/theme/colors';

export default function Security() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const isSub = useSession((st) => st.agent?.role === 'sub');
  const biometrics = useSettings((s) => s.biometrics);
  const setBiometrics = useSettings((s) => s.setBiometrics);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [enablePin, setEnablePin] = useState<string | null>(null);

  const pinInput = [styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text, fontFamily: f.b }];
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

  const changePin = async () => {
    setMsg(null);
    if (next.length !== 4) return setMsg({ text: t('pin_4'), ok: false });
    if (next !== repeat) return setMsg({ text: t('pin_mismatch'), ok: false });
    setBusy(true);
    try {
      await api.changePin(current, next);
      if (biometrics) await savePin(next);
      setCurrent('');
      setNext('');
      setRepeat('');
      setMsg({ text: t('pin_saved'), ok: true });
    } catch (e) {
      setMsg({ text: errorMessage(t, e), ok: false });
    } finally {
      setBusy(false);
    }
  };

  const toggleFingerprint = async (on: boolean) => {
    if (!on) {
      setBiometrics(false);
      await savePin(null);
      return;
    }
    const ok = Platform.OS !== 'web' && (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    if (!ok) return notify(t('fingerprint'), t('fingerprint_unavailable'));
    setEnablePin('');
  };

  const confirmEnable = async () => {
    if (!enablePin || enablePin.length !== 4) return;
    try {
      await api.verifyPin(enablePin);
      await savePin(enablePin);
      setBiometrics(true);
      setEnablePin(null);
    } catch (e) {
      notify(t('error_title'), errorMessage(t, e));
    }
  };

  return (
    <Screen>
      <Header title={t('security_title')} back />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 10 }}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Txt w="s" size={15}>
                {t('fingerprint')}
              </Txt>
              <Txt size={12} muted>
                {t('fingerprint_sub')}
              </Txt>
            </View>
            <Switch
              value={biometrics || enablePin !== null}
              onValueChange={toggleFingerprint}
              accessibilityLabel={t('fingerprint')}
              trackColor={{ true: c.brand, false: c.border }}
              thumbColor="#FFFFFF"
            />
          </View>
          {enablePin !== null ? (
            <View style={{ gap: 8 }}>
              <Txt size={13}>{t('fingerprint_enable_pin')}</Txt>
              <TextInput
                accessibilityLabel={t('current_pin')}
                value={enablePin}
                onChangeText={(v) => setEnablePin(digits(v))}
                keyboardType="number-pad"
                secureTextEntry
                style={pinInput}
              />
              <Button title={t('confirm')} onPress={confirmEnable} disabled={enablePin.length !== 4} />
            </View>
          ) : null}
        </Card>

        <Txt w="b" size={16} style={{ marginTop: 8 }} accessibilityRole="header">
          {t('change_pin')}
        </Txt>
        <Card style={{ gap: 8 }}>
          {(
            [
              [t('current_pin'), current, setCurrent],
              [t('new_pin'), next, setNext],
              [t('repeat_pin'), repeat, setRepeat],
            ] as [string, string, (v: string) => void][]
          ).map(([label, value, set]) => (
            <View key={label} style={{ gap: 6 }}>
              <Txt w="s" size={13}>
                {label}
              </Txt>
              <TextInput
                accessibilityLabel={label}
                value={value}
                onChangeText={(v) => set(digits(v))}
                keyboardType="number-pad"
                secureTextEntry
                style={pinInput}
              />
            </View>
          ))}
          {msg ? (
            <Txt size={13} color={msg.ok ? c.greenStrong : c.red} accessibilityLiveRegion="polite">
              {msg.text}
            </Txt>
          ) : null}
          <Button title={t('save')} onPress={changePin} loading={busy} disabled={current.length !== 4 || !next || !repeat} style={{ marginTop: 6 }} />
        </Card>

        <Txt size={13} muted style={{ lineHeight: 21 }}>
          {isSub ? t('password_note_sub') : t('password_note')}
        </Txt>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { height: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontSize: 18, letterSpacing: 8 },
});
