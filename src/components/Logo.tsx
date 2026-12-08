import { Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { BRAND_FONT, useColors } from '@/theme/colors';

import { Txt } from './ui';

export function Logo({ size = 36 }: { size?: number }) {
  const c = useColors();
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Mybet Cash"
    >
      <Svg width={size} height={size} viewBox="0 0 34 34">
        <Rect x={0} y={0} width={34} height={34} rx={9} fill={c.accent} />
        <Path d="M8 25 V11 L17 19 L26 10" fill="none" stroke="#6E1430" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M20 10 H26 V16" fill="none" stroke="#6E1430" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text style={{ fontFamily: BRAND_FONT, fontSize: size * 0.95, letterSpacing: -0.5, color: c.text }}>
        <Text style={{ color: c.brandText }}>my</Text>
        bet
      </Text>
      <View style={{ backgroundColor: c.accent, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }}>
        <Txt w="x" size={11} color="#1E1A1D" style={{ letterSpacing: 1.4 }}>
          CASH
        </Txt>
      </View>
    </View>
  );
}
