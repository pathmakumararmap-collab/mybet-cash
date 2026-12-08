import { Delete } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useColors } from '@/theme/colors';

import { Txt } from './ui';

type Props = {
  onDigit: (d: string) => void;
  onDelete: () => void;
  /** Optional button in the bottom-left corner (paste, fingerprint) */
  extra?: { label: string; icon: ReactNode; onPress: () => void };
};

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function Keypad({ onDigit, onDelete, extra }: Props) {
  const c = useColors();
  const t = useT();
  return (
    <View style={styles.grid}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((d) => (
            <Key key={d} onPress={() => onDigit(d)} bg={c.card}>
              <Txt w="m" size={24}>
                {d}
              </Txt>
            </Key>
          ))}
        </View>
      ))}
      <View style={styles.row}>
        {extra ? (
          <Key onPress={extra.onPress} label={extra.label}>
            {extra.icon}
          </Key>
        ) : (
          <View style={styles.key} />
        )}
        <Key onPress={() => onDigit('0')} bg={c.card}>
          <Txt w="m" size={24}>
            0
          </Txt>
        </Key>
        <Key onPress={onDelete} onLongPress={onDelete} label={t('delete')}>
          <Delete size={26} color={c.text} strokeWidth={1.8} />
        </Key>
      </View>
    </View>
  );
}

function Key({
  children,
  onPress,
  onLongPress,
  bg,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  bg?: string;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.key, { backgroundColor: bg ?? 'transparent' }, pressed && { opacity: 0.6 }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  key: { flex: 1, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
