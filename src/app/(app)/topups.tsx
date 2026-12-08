import { CalendarPlus } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { api, Transaction } from '@/api';
import { PeriodPicker } from '@/components/PeriodPicker';
import { TransactionSheet } from '@/components/TransactionSheet';
import { TxRow } from '@/components/TxRow';
import { Card, Header, IconButton, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { makePeriod, money, Period, periodLabel } from '@/lib/format';
import { useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

export default function Topups() {
  const c = useColors();
  const t = useT();
  const isMaster = useSession((s) => s.agent?.role === 'master');
  const [period, setPeriod] = useState<Period>(() => makePeriod('month'));
  const [result, setResult] = useState<{ period: Period | null; list: Transaction[] }>({ period: null, list: [] });
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<Transaction | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .getTransactions({ from: period.from, to: period.to })
      .then((r) => alive && setResult({ period, list: r.filter((x) => x.type === 'topup' || (isMaster && x.type === 'to_wm')) }))
      .catch(() => alive && setResult({ period, list: [] }));
    return () => {
      alive = false;
    };
  }, [period, isMaster]);
  const loading = result.period !== period;
  const list = result.list;

  const received = useMemo(() => list.filter((x) => x.type === 'topup').reduce((s, x) => s + x.amount, 0), [list]);

  return (
    <Screen>
      <Header
        title={t('topups_title')}
        subtitle={periodLabel(period)}
        back
        right={
          <IconButton label={t('choose_period')} onPress={() => setOpen(true)}>
            <CalendarPlus size={24} color={c.text} strokeWidth={1.8} />
          </IconButton>
        }
      />
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(x) => x.id}
        renderItem={({ item }) => <TxRow tx={item} onPress={setDetails} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <Card style={{ gap: 4, marginBottom: 12 }}>
            <Txt w="m" size={13} muted>
              {isMaster ? t('received_from_wm') : t('received_from_master')}
            </Txt>
            <Txt w="x" size={24} tabular>
              {money(received)}{' '}
              <Txt w="b" size={15} muted>
                {t('mbc')}
              </Txt>
            </Txt>
          </Card>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={c.brandText} style={{ marginTop: 24 }} />
          ) : (
            <Txt muted center style={{ marginTop: 24 }}>
              {t('no_tx')}
            </Txt>
          )
        }
        ListFooterComponent={
          <Txt size={12} muted style={{ marginTop: 14, lineHeight: 20 }}>
            {t('topups_note')}
          </Txt>
        }
      />
      <TransactionSheet tx={details} onClose={() => setDetails(null)} />
      <PeriodPicker visible={open} onClose={() => setOpen(false)} period={period} onChange={setPeriod} />
    </Screen>
  );
}
