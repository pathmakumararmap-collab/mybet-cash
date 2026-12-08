import Checkbox from '@/components/Checkbox';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { USING_MOCK } from '@/api';
import { Logo } from '@/components/Logo';
import { Button, IconButton, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { useSession } from '@/store/session';
import { useColors, useFontSet } from '@/theme/colors';

export default function Login() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const signIn = useSession((s) => s.signIn);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(username, password, remember);
      router.replace('/home');
    } catch (e) {
      setError(errorMessage(t, e));
    } finally {
      setBusy(false);
    }
  };

  const input = [styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.text, fontFamily: f.r }];

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Txt w="s" size={17} center accessibilityRole="header">
            {t('auth_title')}
          </Txt>
          <View style={{ marginVertical: 40 }}>
            <Logo />
          </View>

          <Txt w="s" size={14} nativeID="lbl-user">
            {t('username')}
          </Txt>
          <TextInput
            accessibilityLabelledBy="lbl-user"
            value={username}
            onChangeText={setUsername}
            placeholder={t('username_ph')}
            placeholderTextColor={c.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            style={input}
          />

          <Txt w="s" size={14} style={{ marginTop: 20 }} nativeID="lbl-pass">
            {t('password')}
          </Txt>
          <View style={[styles.passWrap, { backgroundColor: c.card, borderColor: c.border }]}>
            <TextInput
              accessibilityLabelledBy="lbl-pass"
              value={password}
              onChangeText={setPassword}
              placeholder={t('password_ph')}
              placeholderTextColor={c.muted}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoComplete="password"
              onSubmitEditing={submit}
              style={[styles.passInput, { color: c.text, fontFamily: f.r }]}
            />
            <IconButton label={show ? t('hide_password') : t('show_password')} onPress={() => setShow(!show)}>
              {show ? <EyeOff size={22} color={c.muted} /> : <Eye size={22} color={c.muted} />}
            </IconButton>
          </View>

          <Checkbox checked={remember} onChange={setRemember} label={t('remember')} style={{ marginTop: 18 }} />

          {error ? (
            <Txt size={13} color={c.red} style={{ marginTop: 14 }} accessibilityLiveRegion="polite">
              {error}
            </Txt>
          ) : null}

          <View style={{ flex: 1, minHeight: 32 }} />

          {USING_MOCK ? (
            <Txt size={12} muted style={{ marginBottom: 8 }}>
              {t('demo_hint')}
            </Txt>
          ) : null}
          <Txt size={12} muted style={{ marginBottom: 16 }}>
            {t('version', { v: Constants.expoConfig?.version ?? '1.0.0' })}
          </Txt>
          <Button title={t('login_btn')} onPress={submit} loading={busy} disabled={!username || !password} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, padding: 20, paddingTop: 28 },
  input: { height: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontSize: 15, marginTop: 8 },
  passWrap: { height: 52, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, marginTop: 8 },
  passInput: { flex: 1, minWidth: 0, fontSize: 15, height: '100%' },
});
