import * as Clipboard from 'expo-clipboard';
import { ClipboardPaste } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, TextInputInstance, TextStyle, View } from 'react-native';

import { api } from '@/api';
import { Keypad } from '@/components/Keypad';
import { Button, Header, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { newKey } from '@/lib/format';
import { go } from '@/lib/nav';
import { useFlow } from '@/store/session';
import { numberFonts, useColors } from '@/theme/colors';

const MAX = 12;
/** Browsers draw a focus box around inputs; the underline already shows the field. */
const noFocusRing = { outlineStyle: 'none' } as unknown as TextStyle;

type Sel = { start: number; end: number };

export default function DepositGameId() {
  const c = useColors();
  const t = useT();
  const setDraft = useFlow((s) => s.setDraft);
  const input = useRef<TextInputInstance>(null);
  const [id, setId] = useState('');
  // Where the cursor is. The on-screen keypad types and deletes here, so a digit in the
  // middle of the ID can be fixed by tapping it instead of deleting everything after it.
  const [sel, setSel] = useState<Sel>({ start: 0, end: 0 });
  // After a keypad press the input reports a few stale cursor positions while it refocuses;
  // they are ignored for a moment so the cursor stays where the keypad put it.
  const ignoreSelUntil = useRef(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (value: string, caret: number) => {
    ignoreSelUntil.current = Date.now() + 150;
    if (!input.current?.isFocused()) input.current?.focus();
    setError(null);
    setId(value);
    setSel({ start: caret, end: caret });
  };

  const typeDigit = (d: string) => {
    const start = Math.min(sel.start, id.length);
    const end = Math.min(sel.end, id.length);
    if (start === end && id.length >= MAX) return;
    update(id.slice(0, start) + d + id.slice(end), start + 1);
  };

  const deleteDigit = () => {
    const start = Math.min(sel.start, id.length);
    const end = Math.min(sel.end, id.length);
    if (start !== end) return update(id.slice(0, start) + id.slice(end), start);
    if (start === 0) return;
    update(id.slice(0, start - 1) + id.slice(start), start - 1);
  };

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    const digits = text.replace(/\D/g, '').slice(0, MAX);
    if (digits) update(digits, digits.length);
  };

  const next = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const player = await api.lookupPlayer(id);
      if (player.status !== 'active') {
        setError(t('err_player_blocked'));
        return;
      }
      setDraft({ kind: 'deposit', player, amount: 0, key: newKey() });
      go('/deposit/amount');
    } catch (e) {
      setError(errorMessage(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title={t('deposit')} subtitle={t('step', { n: 1 })} close />
      <View style={styles.center}>
        <Txt w="s" size={15} nativeID="lbl-game-id">
          {t('enter_game_id')}
        </Txt>
        <TextInput
          ref={input}
          accessibilityLabelledBy="lbl-game-id"
          accessibilityHint={t('edit_game_id')}
          value={id}
          // Hardware keyboards and paste menus still work; only digits are kept.
          onChangeText={(v) => {
            const digits = v.replace(/\D/g, '').slice(0, MAX);
            setError(null);
            setId(digits);
          }}
          selection={sel}
          onSelectionChange={(e) => {
            if (Date.now() < ignoreSelUntil.current) return;
            setSel(e.nativeEvent.selection);
          }}
          // The app's keypad is used, so the phone keyboard must not open on tap.
          inputMode="none"
          autoFocus
          caretHidden={false}
          contextMenuHidden={false}
          maxLength={MAX}
          placeholder="0000000000"
          placeholderTextColor={c.border}
          cursorColor={c.brand}
          selectionColor={c.brandSoft}
          underlineColorAndroid="transparent"
          style={[
            styles.idInput,
            { color: c.text, borderBottomColor: error ? c.red : c.brand, fontFamily: numberFonts.x, fontSize: id.length > 10 ? 28 : 34 },
            Platform.OS === 'web' && noFocusRing,
          ]}
        />
        <Txt size={12} color={error ? c.red : c.muted} center accessibilityLiveRegion="polite">
          {error ?? t('name_next_step')}
        </Txt>
      </View>
      <View style={styles.bottom}>
        <Button title={t('next')} onPress={next} loading={busy} disabled={id.length < 4} />
        <Keypad
          onDigit={typeDigit}
          onDelete={deleteDigit}
          extra={{ label: t('paste'), icon: <ClipboardPaste size={24} color={c.muted} strokeWidth={1.8} />, onPress: paste }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  idInput: {
    alignSelf: 'stretch',
    minWidth: 0,
    marginHorizontal: 12,
    textAlign: 'center',
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
    paddingVertical: 6,
    paddingHorizontal: 0,
    borderBottomWidth: 2,
  },
  bottom: { padding: 16, paddingBottom: 12, gap: 12 },
});
