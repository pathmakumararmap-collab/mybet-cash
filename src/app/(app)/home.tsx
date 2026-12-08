import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { Bell, ChevronRight, Download, FileText, SquareArrowOutUpRight, Upload, User } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { api, Transaction } from '@/api';
import { TransactionSheet } from '@/components/TransactionSheet';
import { TxRow } from '@/components/TxRow';
import { OtaBanner } from '@/components/UpdateGate';
import { IconButton, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { notify } from '@/lib/dialog';
import { makePeriod, money, whole } from '@/lib/format';
import { go } from '@/lib/nav';
import { kindLabel } from '@/lib/opLabel';
import { pushSupported } from '@/lib/push';
import { usePending } from '@/store/pending';
import { useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

export default function Home() {
  const c = useColors();
  const t = useT();
  const agent = useSession((s) => s.agent);
  const wallet = useSession((s) => s.wallet);
  const refreshWallet = useSession((s) => s.refreshWallet);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [unread, setUnread] = useState(0);
  const [details, setDetails] = useState<Transaction | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const month = makePeriod('month');
    const [, list, count] = await Promise.all([
      refreshWallet(),
      api.getTransactions({ ...month, limit: 5 }),
      api.getUnreadCount().catch(() => 0),
    ]);
    setRecent(list);
    setUnread(count);
  }, [refreshWallet]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
      // A push alert while Home is open updates the bell count and balance straight away.
      if (!pushSupported()) return;
      const sub = Notifications.addNotificationReceivedListener(() => load().catch(() => {}));
      return () => sub.remove();
    }, [load]),
  );

  // While a recent deposit can still be cancelled, check every 15 s, so its timer bubble goes
  // away as soon as the player starts playing with the money.
  const cancellable = recent.some((x) => (x.cancelSecondsLeft ?? 0) > 0);
  useFocusEffect(
    useCallback(() => {
      if (!cancellable) return;
      const id = setInterval(() => load().catch(() => {}), 15_000);
      return () => clearInterval(id);
    }, [cancellable, load]),
  );

  // A money action whose answer was lost. Keep asking the server every 10 s while Home is open;
  // until it is known, Deposit / Withdraw / Send to WM open the checking screen instead.
  const op = usePending((s) => s.op);
  const setOp = usePending((s) => s.setOp);
  const pendingOp = op && op.eposId === agent?.eposId ? op : null;
  useFocusEffect(
    useCallback(() => {
      if (!pendingOp) return;
      let alive = true;
      const vars = { kind: kindLabel(t, pendingOp.kind), amount: money(pendingOp.amount) };
      const check = async () => {
        try {
          const r = await api.getOperation(pendingOp.key);
          if (!alive || r.status === 'processing') return;
          setOp(null);
          load().catch(() => {});
          if (r.status === 'done') notify(t('op_done_title'), t('op_done_msg', vars));
          else notify(t('failed_title'), t('op_failed_msg', vars));
        } catch {
          // Still offline; the next round will try again.
        }
      };
      check();
      const id = setInterval(check, 10_000);
      return () => {
        alive = false;
        clearInterval(id);
      };
    }, [pendingOp, setOp, load, t]),
  );
  const startMoney = (href: '/deposit' | '/payout' | '/send-to-wm') => go(pendingOp ? '/checking' : href);

  const onChanged = (next: Transaction) => {
    setDetails(next);
    setRecent((list) => list.map((x) => (x.id === next.id ? next : x)));
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load().catch(() => {});
    setRefreshing(false);
  };

  // No daily limit by default; the bar only shows if Mybet sets a limit for this agent.
  const limit = wallet?.dailyLimit ?? null;
  const used = wallet?.usedDepositToday ?? 0;
  const paid = wallet?.usedWithdrawalToday ?? 0;
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;

  return (
    <Screen edges={['top']} style={{ backgroundColor: c.header }}>
      <View style={[styles.top, { backgroundColor: c.header }]}>
        <IconButton label={t('profile')} onPress={() => go('/profile')} style={[styles.topBtn, { backgroundColor: c.card }]}>
          <User size={24} color={c.text} strokeWidth={1.8} />
        </IconButton>
        <View style={{ alignItems: 'center' }}>
          <Txt w="b" size={11} muted style={{ letterSpacing: 0.8 }}>
            {t('epos_id')}
          </Txt>
          <Txt w="b" size={18} tabular>
            {agent?.eposId}
          </Txt>
        </View>
        <IconButton
          label={unread ? `${t('notifications')}, ${t('n_unread', { n: unread })}` : t('notifications')}
          onPress={() => go('/notifications')}
          style={[styles.topBtn, { backgroundColor: c.card }]}
        >
          <Bell size={24} color={c.text} strokeWidth={1.8} />
          {unread ? (
            <View style={[styles.badge, { backgroundColor: c.red, borderColor: c.header }]}>
              <Txt w="x" size={10} color="#FFFFFF" tabular>
                {unread > 9 ? '9+' : unread}
              </Txt>
            </View>
          ) : null}
        </IconButton>
      </View>

      <ScrollView
        style={{ backgroundColor: c.bg }}
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.brandText} />}
      >
        <OtaBanner />
        {pendingOp ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => go('/checking')}
            style={[styles.pending, { backgroundColor: c.amberSoft }]}
          >
            <ActivityIndicator color={c.amber} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt w="b" size={14} color={c.amber}>
                {t('banner_title')}
              </Txt>
              <Txt size={12} color={c.amber} numberOfLines={1}>
                {t('banner_sub', { kind: kindLabel(t, pendingOp.kind), amount: money(pendingOp.amount) })}
              </Txt>
            </View>
            <ChevronRight size={18} color={c.amber} />
          </Pressable>
        ) : null}

        <View style={[styles.balance, { backgroundColor: c.card }]}>
          <View style={styles.between}>
            <Txt w="m" muted>
              {t('epos_balance')}
            </Txt>
            <IconButton label={t('topup_history')} onPress={() => go('/topups')} style={{ marginRight: -10, marginVertical: -10 }}>
              <FileText size={24} color={c.brandText} strokeWidth={1.9} />
            </IconButton>
          </View>
          <Txt w="x" size={28} tabular style={{ letterSpacing: -0.5 }}>
            {money(wallet?.balance ?? 0)}{' '}
            <Txt w="b" size={16} muted>
              {t('mbc')}
            </Txt>
          </Txt>
          {limit === null ? (
            <View style={[styles.today, { borderTopColor: c.subtle }]}>
              <View style={styles.between}>
                <Txt w="s" size={13}>
                  {t('today_label')}
                </Txt>
                <Txt size={12} muted>
                  {t('no_daily_limit')}
                </Txt>
              </View>
              <View style={styles.todayRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={12} muted>
                    {t('today_deposits')}
                  </Txt>
                  <Txt w="b" size={16} tabular color={c.greenStrong}>
                    {whole(used)}
                  </Txt>
                </View>
                <View style={[styles.vline, { backgroundColor: c.subtle }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={12} muted>
                    {t('today_payouts')}
                  </Txt>
                  <Txt w="b" size={16} tabular color={c.red}>
                    {whole(paid)}
                  </Txt>
                </View>
              </View>
            </View>
          ) : (
            <>
              <View style={[styles.between, { marginTop: 10 }]}>
                <Txt size={13}>{t('limit_used')}</Txt>
                <Txt w="b" size={13} tabular>
                  {whole(used)} / {whole(limit)}
                </Txt>
              </View>
              <View
                style={[styles.bar, { backgroundColor: c.subtle }]}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: limit, now: used }}
              >
                <View style={{ width: `${pct}%`, height: '100%', borderRadius: 999, backgroundColor: c.brand }} />
              </View>
              <Txt size={12} muted>
                {t('remaining_today', { amount: whole(Math.max(0, limit - used)) })}
              </Txt>
              <Txt size={12} muted tabular>
                {t('withdrawals_today', { used: whole(paid), limit: whole(limit) })}
              </Txt>
            </>
          )}
        </View>

        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => startMoney('/deposit')} style={[styles.action, { backgroundColor: c.card }]}>
            <Download size={26} color={c.green} strokeWidth={2} />
            <Txt w="b" size={16} color={c.green}>
              {t('deposit')}
            </Txt>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => startMoney('/payout')} style={[styles.action, { backgroundColor: c.card }]}>
            <Upload size={26} color={c.red} strokeWidth={2} />
            <Txt w="b" size={16} color={c.red}>
              {t('withdraw')}
            </Txt>
          </Pressable>
        </View>

        {agent?.role === 'master' ? (
          <Pressable accessibilityRole="button" onPress={() => startMoney('/send-to-wm')} style={[styles.wmRow, { backgroundColor: c.card }]}>
            <View style={[styles.wmIcon, { backgroundColor: c.amberSoft }]}>
              <SquareArrowOutUpRight size={20} color={c.amber} strokeWidth={2} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt w="s" numberOfLines={1}>
                {t('send_to_wm_row')}
              </Txt>
              <Txt size={12} muted numberOfLines={1}>
                {t('master_only')}
              </Txt>
            </View>
            <ChevronRight size={18} color={c.muted} />
          </Pressable>
        ) : null}

        <View style={[styles.between, { marginTop: 6 }]}>
          <Txt w="b" size={17} accessibilityRole="header">
            {t('recent')}
          </Txt>
          <IconButton label={t('all_transactions')} onPress={() => go('/transactions')}>
            <SquareArrowOutUpRight size={24} color={c.brandText} strokeWidth={1.9} />
          </IconButton>
        </View>
        {recent.length === 0 ? (
          <Txt muted center style={{ paddingVertical: 24 }}>
            {t('no_tx')}
          </Txt>
        ) : (
          recent.map((tx) => <TxRow key={tx.id} tx={tx} onPress={setDetails} />)
        )}
      </ScrollView>
      <TransactionSheet tx={details} onClose={() => setDetails(null)} onChanged={onChanged} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  topBtn: { width: 44, height: 44, borderRadius: 13 },
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  balance: { borderRadius: 20, padding: 16, gap: 6 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { height: 10, borderRadius: 999, overflow: 'hidden' },
  today: { marginTop: 10, paddingTop: 12, borderTopWidth: 1, gap: 8 },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vline: { width: 1, alignSelf: 'stretch' },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, height: 84, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 8 },
  wmRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingHorizontal: 14, height: 56 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wmIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
