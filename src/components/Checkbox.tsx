import { Check } from 'lucide-react-native';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';

import { useColors } from '@/theme/colors';

import { Txt } from './ui';

export default function Checkbox({
  checked,
  onChange,
  label,
  style,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }, style]}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: checked ? c.brand : c.muted,
          backgroundColor: checked ? c.brand : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <Check size={16} color={c.onBrand} strokeWidth={3} /> : null}
      </View>
      <Txt w="m" size={15}>
        {label}
      </Txt>
    </Pressable>
  );
}
