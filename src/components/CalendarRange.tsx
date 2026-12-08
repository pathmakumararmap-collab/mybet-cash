import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { endOfDay, startOfDay } from '@/lib/format';
import { useColors } from '@/theme/colors';

import { Button, IconButton, Txt } from './ui';

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type Props = { initialFrom: Date; initialTo: Date; onApply: (from: Date, to: Date) => void };

/** Month grid: tap the first day, then the last day. Future days are disabled. */
export function CalendarRange({ initialFrom, initialTo, onApply }: Props) {
  const c = useColors();
  const t = useT();
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(new Date(initialTo.getFullYear(), initialTo.getMonth(), 1));
  const [from, setFrom] = useState<Date | null>(startOfDay(initialFrom));
  const [to, setTo] = useState<Date | null>(startOfDay(initialTo));

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const list: (Date | null)[] = Array(first.getDay()).fill(null);
    for (let d = 1; d <= days; d++) list.push(new Date(month.getFullYear(), month.getMonth(), d));
    while (list.length % 7) list.push(null);
    return list;
  }, [month]);

  const pick = (d: Date) => {
    if (!from || (from && to)) {
      setFrom(d);
      setTo(null);
    } else if (d < from) {
      setFrom(d);
    } else {
      setTo(d);
    }
  };

  const inRange = (d: Date) => from && to && d >= from && d <= to;
  const isEdge = (d: Date) => (from && d.getTime() === from.getTime()) || (to && d.getTime() === to.getTime());
  const canGoNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= today;

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.monthRow}>
        <Txt w="s" size={16}>
          {MONTHS_EN[month.getMonth()]} {month.getFullYear()}
        </Txt>
        <View style={{ flexDirection: 'row' }}>
          <IconButton label="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
            <ChevronLeft size={24} color={c.text} />
          </IconButton>
          <IconButton
            label="Next month"
            disabled={!canGoNext}
            onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          >
            <ChevronRight size={24} color={canGoNext ? c.text : c.border} />
          </IconButton>
        </View>
      </View>
      <View style={styles.week}>
        {DAYS_EN.map((d) => (
          <Txt key={d} size={12} muted center style={styles.cellText}>
            {d}
          </Txt>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={styles.cell} />;
          const future = d > today;
          const edge = isEdge(d);
          const mid = inRange(d) && !edge;
          return (
            <Pressable
              key={d.toISOString()}
              disabled={future}
              onPress={() => pick(d)}
              accessibilityRole="button"
              accessibilityState={{ selected: !!edge, disabled: future }}
              style={[styles.cell, edge && { backgroundColor: c.brand, borderRadius: 12 }, mid && { backgroundColor: c.brandSoft }]}
            >
              <Txt w={edge ? 'b' : 'm'} size={15} color={edge ? c.onBrand : future ? c.border : c.text} tabular>
                {d.getDate()}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Txt size={12} muted center>
        {t('pick_start')}
      </Txt>
      <Button title={t('apply')} disabled={!from} onPress={() => from && onApply(startOfDay(from), endOfDay(to ?? from))} />
    </View>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4 },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  cellText: { width: `${100 / 7}%` },
});
