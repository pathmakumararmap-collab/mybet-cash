import { CalendarPlus, Download, Search, Upload } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { api, Transaction, TxType } from '@/api';
import { PeriodPicker } from '@/components/PeriodPicker';
import { Sheet } from '@/components/Sheet';
import { TransactionSheet } from '@/components/TransactionSheet';
import { TxRow } from '@/components/TxRow';
import { Button, Header, IconButton, Screen, Txt } from '@/components/ui';
import { errorMessage, useT } from '@/i18n';
import { notify } from '@/lib/dialog';
import { shareExport } from '@/lib/export';
import { date, makePeriod, money, Period, periodLabel } from '@/lib/format';
import { useSession } from '@/store/session';
import { useColors, useFontSet } from '@/theme/colors';

type Filter = TxType | 'all';

export default function Transactions() {
  const c = useColors();
  const f = useFontSet();
  const t = useT();
  const [period, setPeriod] = useState<Period>(() => makePeriod('today'));
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [result, setResult] = useState<{ key: string; list: Transaction[] }>({ key: '', list: [] });
  const [periodOpen, setPeriodOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'xlsx' | null>(null);
  const [details, setDetails] = useState<Transaction | null>(null);
  const isSub = useSession((s) => s.agent?.role === 'sub');

  const queryKey = `${period.from.getTime()}|${period.to.getTime()}|${search}`;
  useEffect(() => {
    let alive = true;
    const key = `${period.from.getTime()}|${period.to.getTime()}|${search}`;
    const timer = setTimeout(() => {
      api
        .getTransactions({ from: period.from, to: period.to, search })
        .then((list) => alive && setResult({ key, list }))
        .catch(() => alive && setResult({ key, list: [] }));
    }, search ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [period, search]);
  const loading = result.key !== queryKey;
  const list = result.list;

  const shown = useMemo(() => (filter === 'all' ? list : list.filter((x) => x.type === filter)), [list, filter]);
  // Cancelled transactions stay in the list (marked) but never count in totals or downloads.
  const totals = useMemo(() => {
    const ok = list.filter((x) => x.status !== 'cancelled');
    return {
      dep: ok.filter((x) => x.type === 'deposit').reduce((s, x) => s + x.amount, 0),
      wd: ok.filter((x) => x.type === 'withdrawal').reduce((s, x) => s - x.amount, 0),
    };
  }, [list]);

  const download = async (format: 'csv' | 'xlsx') => {
    const rows = shown.filter((x) => x.status !== 'cancelled');
    if (!rows.length) return notify(t('download_title'), t('export_empty'));
    setExporting(format);
    try {
      const name = `mybet-cash_${date(period.from)}_${date(period.to)}`.replace(/\./g, '-');
      await shareExport(t, rows, format, name, isSub);
      setExportOpen(false);
    } catch (e) {
      notify(t('error_title'), errorMessage(t, e));
    } finally {
      setExporting(null);
    }
  };

  const filters: [Filter, string][] = [
    ['all', t('f_all')],
    ['deposit', t('f_dep')],
    ['withdrawal', t('f_wd')],
    ['topup', t('f_top')],
    ['to_wm', t('f_wm')],
  ];

  const header = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={[styles.totals, { backgroundColor: c.card }]}>
        <View style={[styles.total, { borderRightWidth: 1, borderRightColor: c.subtle }]}>
          <View style={styles.totalLabel}>
            <Download size={20} color={c.green} strokeWidth={2} />
            <Txt w="s" color={c.green}>
              {t('total_deposit')}
            </Txt>
          </View>
          <Txt w="x" size={18} color={c.green} tabular>
            {money(totals.dep)}
          </Txt>
        </View>
        <View style={styles.total}>
          <View style={styles.totalLabel}>
            <Upload size={20} color={c.red} strokeWidth={2} />
            <Txt w="s" color={c.red}>
              {t('total_withdrawal')}
            </Txt>
          </View>
          <Txt w="x" size={18} color={c.red} tabular>
            {money(totals.wd)}
          </Txt>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.search, { backgroundColor: c.input }]}>
          <Search size={20} color={c.muted} />
          <TextInput
            accessibilityLabel={t('search_label')}
            value={search}
            onChangeText={(v) => setSearch(v.replace(/\D/g, ''))}
            placeholder={t('search_ph')}
            placeholderTextColor={c.muted}
            keyboardType="number-pad"
            style={{ flex: 1, fontSize: 15, color: c.text, fontFamily: f.r, height: '100%' }}
          />
        </View>
        <IconButton label={t('export_list')} onPress={() => setExportOpen(true)} style={[styles.square, { backgroundColor: c.card }]}>
          <Download size={22} color={c.text} strokeWidth={1.9} />
        </IconButton>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {filters.map(([key, label]) => {
          const on = filter === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setFilter(key)}
              style={[styles.tab, on && { borderColor: c.brandText, backgroundColor: c.card }]}
            >
              <Txt w={on ? 'b' : 's'} color={on ? c.brandText : c.muted}>
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <Screen>
      <Header
        title={t('tx_title')}
        subtitle={periodLabel(period)}
        back
        right={
          <IconButton label={t('choose_period')} onPress={() => setPeriodOpen(true)}>
            <CalendarPlus size={24} color={c.text} strokeWidth={1.8} />
          </IconButton>
        }
      />
      <FlatList
        data={loading ? [] : shown}
        keyExtractor={(x) => x.id}
        renderItem={({ item }) => <TxRow tx={item} onPress={setDetails} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={c.brandText} style={{ marginTop: 24 }} />
          ) : (
            <Txt muted center style={{ marginTop: 24 }}>
              {t('no_tx')}
            </Txt>
          )
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      />

      <TransactionSheet
        tx={details}
        onClose={() => setDetails(null)}
        onChanged={(next) => {
          setDetails(next);
          setResult((r) => ({ ...r, list: r.list.map((x) => (x.id === next.id ? next : x)) }));
        }}
      />

      <PeriodPicker visible={periodOpen} onClose={() => setPeriodOpen(false)} period={period} onChange={setPeriod} />

      <Sheet visible={exportOpen} onClose={() => setExportOpen(false)} title={t('download_title')}>
        <Txt size={13} muted center style={{ marginBottom: 10, lineHeight: 20 }}>
          {t('download_hint')} ({periodLabel(period)})
        </Txt>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button variant="outline" title={t('excel')} loading={exporting === 'xlsx'} onPress={() => download('xlsx')} style={{ flex: 1 }} />
          <Button variant="outline" title={t('csv')} loading={exporting === 'csv'} onPress={() => download('csv')} style={{ flex: 1 }} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: 'row', borderRadius: 18, paddingVertical: 16 },
  total: { flex: 1, alignItems: 'center', gap: 4 },
  totalLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  search: { flex: 1, height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  square: { width: 48, height: 48, borderRadius: 14 },
  tab: { height: 44, paddingHorizontal: 18, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
});
