import { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useColors } from '@/theme/colors';

import { Txt } from './ui';

/** Bottom sheet: dims the screen, tap outside to close. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const c = useColors();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.wrap}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.overlay }]} onPress={onClose} accessibilityLabel={t('close')} />
        <View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: 24 + insets.bottom }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          {title ? (
            <Txt w="b" size={17} center style={{ marginBottom: 10 }} accessibilityRole="header">
              {title}
            </Txt>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 10, gap: 6 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 999, marginBottom: 10 },
});
