import { Check, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useT } from '@/i18n';
import { makePeriod, Period } from '@/lib/format';
import { useColors } from '@/theme/colors';

import { CalendarRange } from './CalendarRange';
import { Sheet } from './Sheet';
import { Txt } from './ui';

/** "Display period" sheet: today, last 7 days, last 30 days, or pick dates on a calendar. */
export function PeriodPicker({ visible, onClose, period, onChange }: { visible: boolean; onClose: () => void; period: Period; onChange: (p: Period) => void }) {
  const t = useT();
  const [calendar, setCalendar] = useState(false);

  const pick = (kind: 'today' | 'week' | 'month') => {
    onChange(makePeriod(kind));
    onClose();
  };

  return (
    <>
      <Sheet visible={visible} onClose={onClose} title={t('display_period')}>
        <Option label={t('p_today')} selected={period.kind === 'today'} onPress={() => pick('today')} />
        <Option label={t('p_week')} selected={period.kind === 'week'} onPress={() => pick('week')} />
        <Option label={t('p_month')} selected={period.kind === 'month'} onPress={() => pick('month')} />
        <Option
          label={t('p_custom')}
          selected={period.kind === 'custom'}
          chevron
          onPress={() => {
            onClose();
            setCalendar(true);
          }}
        />
      </Sheet>
      <Sheet visible={calendar} onClose={() => setCalendar(false)} title={t('p_custom')}>
        <CalendarRange
          initialFrom={period.from}
          initialTo={period.to}
          onApply={(from, to) => {
            onChange({ kind: 'custom', from, to });
            setCalendar(false);
          }}
        />
      </Sheet>
    </>
  );
}

export function Option({ label, selected, chevron, onPress }: { label: string; selected?: boolean; chevron?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[styles.option, selected && { backgroundColor: c.bg }]}
    >
      <Txt w={selected ? 's' : 'm'} size={16}>
        {label}
      </Txt>
      {chevron ? <ChevronRight size={20} color={c.muted} /> : selected ? <Check size={20} color={c.brandText} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: { height: 52, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
