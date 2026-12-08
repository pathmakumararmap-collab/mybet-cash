import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, X } from 'lucide-react-native';
import { ReactNode, useRef } from 'react';
import {
  ActivityIndicator,
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { goBack, goHome } from '@/lib/nav';
import { numberFonts, useColors, useFontSet, Weight } from '@/theme/colors';

type TxtProps = TextProps & {
  w?: Weight;
  size?: number;
  color?: string;
  muted?: boolean;
  tabular?: boolean;
  center?: boolean;
};

export function Txt({ w = 'r', size = 14, color, muted, tabular, center, style, ...rest }: TxtProps) {
  const c = useColors();
  const f = useFontSet();
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: tabular ? numberFonts[w] : f[w], fontSize: size, color: color ?? (muted ? c.muted : c.text) },
        tabular && { fontVariant: ['tabular-nums'] },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

export function Screen({ children, edges = ['top', 'bottom'], style }: { children: ReactNode; edges?: Edge[]; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: c.bg }, style]}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      {children}
    </SafeAreaView>
  );
}

type HeaderProps = {
  title: string;
  subtitle?: string;
  back?: boolean | (() => void);
  close?: boolean;
  right?: ReactNode;
};

export function Header({ title, subtitle, back, close, right }: HeaderProps) {
  const c = useColors();
  const t = useT();
  const onBack = typeof back === 'function' ? back : goBack;
  return (
    <View style={[styles.header, { backgroundColor: c.card, borderBottomColor: c.border }]}>
      <View style={styles.headerSide}>
        {back ? (
          <IconButton label={t('back')} onPress={onBack}>
            <ArrowLeft size={24} color={c.text} strokeWidth={2} />
          </IconButton>
        ) : null}
      </View>
      <View style={styles.headerTitle}>
        <Txt w="b" size={17} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt size={12} muted tabular numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.headerSide, { alignItems: 'flex-end' }]}>
        {right ??
          (close ? (
            <IconButton label={t('close')} onPress={goHome}>
              <X size={24} color={c.text} strokeWidth={2} />
            </IconButton>
          ) : null)}
      </View>
    </View>
  );
}

/**
 * Ignores a second press that comes within `ms` of the first one, so a quick double tap
 * runs the action once (opening a sheet twice, submitting twice, and so on).
 */
export function useOnePress<A extends unknown[]>(fn: ((...args: A) => void) | null | undefined, ms = 600) {
  const last = useRef(0);
  if (!fn) return undefined;
  return (...args: A) => {
    const now = Date.now();
    if (now - last.current < ms) return;
    last.current = now;
    fn(...args);
  };
}

export function IconButton({
  label,
  children,
  style,
  onPress,
  ...rest
}: PressableProps & { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const press = useOnePress<[GestureResponderEvent]>(onPress);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }, style]}
      onPress={press}
      {...rest}
    >
      {children}
    </Pressable>
  );
}

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style }: ButtonProps) {
  const c = useColors();
  const primary = variant === 'primary';
  const off = disabled || loading;
  const press = useOnePress(onPress, 800);
  // outline and danger are both bordered; danger is red for actions that undo money moves.
  const line = variant === 'danger' ? c.red : c.brandText;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : press}
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: off ? c.input : c.brand }
          : { backgroundColor: variant === 'danger' ? c.redSoft : c.card, borderWidth: 1.5, borderColor: line },
        pressed && !off && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? c.onBrand : line} />
      ) : (
        <>
          {icon}
          <Txt w="b" size={16} color={primary ? (off ? c.muted : c.onBrand) : line}>
            {title}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.card, borderRadius: 18, padding: 16 }, style]}>{children}</View>;
}

/** Label on the left, value on the right; used in summaries and receipts. */
export function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.infoRow, !last && { borderBottomWidth: 1, borderBottomColor: c.subtle }]}>
      <Txt size={13} muted>
        {label}
      </Txt>
      <Txt w="b" size={13} tabular style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Txt>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? c.brand : c.card }]}
    >
      <Txt w="b" size={14} color={selected ? c.onBrand : c.text} tabular>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Badge({ label, tone = 'brand' }: { label: string; tone?: 'brand' | 'green' | 'red' }) {
  const c = useColors();
  const map = {
    brand: [c.brandSoft, c.brandText],
    green: [c.greenSoft, c.greenStrong],
    red: [c.redSoft, c.red],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 }}>
      <Txt w="x" size={11} color={fg} style={{ letterSpacing: 0.6 }}>
        {label}
      </Txt>
    </View>
  );
}

export function Avatar({ name, size = 46, solid }: { name: string; size?: number; solid?: boolean }) {
  const c = useColors();
  const initials = name
    .replace(/[^A-Za-z඀-෿ ]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: solid ? c.brand : c.brandSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt w="x" size={size * 0.35} color={solid ? c.onBrand : c.brandText}>
        {initials || '?'}
      </Txt>
    </View>
  );
}

export const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: 56, justifyContent: 'center' },
  headerTitle: { flex: 1, alignItems: 'center' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  button: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  infoRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chip: { height: 44, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
