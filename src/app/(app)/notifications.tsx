import { Bell, CalendarPlus, CheckCheck, CirclePlus, Coins, LucideIcon, Megaphone, Upload } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, View } from 'react-native';

import { api, AppNotification, NotificationKind } from '@/api';
import { PeriodPicker } from '@/components/PeriodPicker';
import { Header, IconButton, Screen, Txt } from '@/components/ui';
import { T, useT } from '@/i18n';
import { date, makePeriod, money, Period, periodLabel, startOfDay, time } from '@/lib/format';
import { go } from '@/lib/nav';
import { useSession } from '@/store/session';
import { Palette, useColors } from '@/theme/colors';

type Tab = 'new' | 'read';

/** Title and text in the app's language, built from the notification kind. */
function texts(t: T, n: AppNotification, isSub: boolean) {
  const amount = money(n.amount ?? 0);
  switch (n.kind) {
    case 'topup':
      return { title: t('n_topup_title'), body: isSub ? t('n_topup_body_sub', { amount }) : t('n_topup_body', { amount }) };
    case 'withdrawal_request':
      return { title: t('n_wd_title'), body: t('n_wd_body', { amount, name: n.playerName ?? '', id: n.gameId ?? '' }) };
    case 'commission':
      return { title: t('n_comm_title'), body: t('n_comm_body', { amount }) };
    default:
      return { title: n.title || t('n_notice_title'), body: n.body ?? '' };
  }
}

function look(c: Palette, kind: NotificationKind): [string, string, LucideIcon] {
  switch (kind) {
    case 'topup':
      return [c.brandSoft, c.brandText, CirclePlus];
    case 'withdrawal_request':
      return [c.redSoft, c.red, Upload];
    case 'commission':
      return [c.amberSoft, c.amber, Coins];
    default:
      return [c.subtle, c.text, Megaphone];
  }
}

function dayLabel(t: T, iso: string) {
  const d = startOfDay(new Date(iso)).getTime();
  const today = startOfDay(new Date()).getTime();
  if (d === today) return t('today');
  if (d === today - 86400000) return t('yesterday');
  return date(iso);
}

export default function Notifications() {
  const c = useColors();
  const t = useT();
  const [period, setPeriod] = useState<Period>(() => makePeriod('month'));
  const [tab, setTab] = useState<Tab>('new');
  const [result, setResult] = useState<{ period: Period | null; list: AppNotification[] }>({ period: null, list: [] });
  const [periodOpen, setPeriodOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .getNotifications({ from: period.from, to: period.to })
      .then((list) => alive && setResult({ period, list }))
      .catch(() => alive && setResult({ period, list: [] }));
    return () => {
      alive = false;
    };
  }, [period]);
  const loading = result.period !== period;

  const unread = result.list.filter((n) => !n.read).length;
  const sections = useMemo(() => {
    const groups = new Map<string, AppNotification[]>();
    for (const n of result.list) {
      if (n.read !== (tab === 'read')) continue;
      const key = dayLabel(t, n.createdAt);
      groups.set(key, [...(groups.get(key) ?? []), n]);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [result.list, tab, t]);

  const markRead = (ids: string[] | 'all') => {
    setResult((r) => ({ ...r, list: r.list.map((n) => (ids === 'all' || ids.includes(n.id) ? { ...n, read: true } : n)) }));
    api.markNotificationsRead(ids).catch(() => {});
  };

  const open = (n: AppNotification) => {
    if (!n.read) markRead([n.id]);
    if (n.kind === 'withdrawal_request') go('/payout');
    else if (n.kind === 'topup') go('/topups');
  };

  return (
    <Screen>
      <Header
        title={t('notifications')}
        subtitle={periodLabel(period)}
        back
        right={
          <IconButton label={t('choose_period')} onPress={() => setPeriodOpen(true)}>
            <CalendarPlus size={24} color={c.text} strokeWidth={1.8} />
          </IconButton>
        }
      />

      <View style={[styles.tabs, { backgroundColor: c.card, borderBottomColor: c.border }]} accessibilityRole="tablist">
        {(
          [
            ['new', unread ? `${t('n_new')} (${unread})` : t('n_new')],
            ['read', t('n_read')],
          ] as [Tab, string][]
        ).map(([key, label]) => {
          const on = tab === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setTab(key)}
              style={styles.tab}
            >
              <Txt w={on ? 'b' : 'm'} size={15} color={on ? c.brandText : c.muted}>
                {label}
              </Txt>
              <View style={[styles.underline, on && { backgroundColor: c.brandText }]} />
            </Pressable>
          );
        })}
      </View>

      <SectionList
        sections={loading ? [] : sections}
        keyExtractor={(n) => n.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 32 }}
        ListHeaderComponent={
          tab === 'new' && unread > 0 && !loading ? (
            <Pressable accessibilityRole="button" onPress={() => markRead('all')} style={styles.markAll} hitSlop={6}>
              <CheckCheck size={18} color={c.brandText} strokeWidth={2} />
              <Txt w="s" size={13} color={c.brandText}>
                {t('mark_all_read')}
              </Txt>
            </Pressable>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <Txt w="b" size={13} muted style={styles.section} accessibilityRole="header">
            {section.title}
          </Txt>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => <NoteCard note={item} onPress={() => open(item)} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={c.brandText} style={{ marginTop: 32 }} />
          ) : (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: c.card }]}>
                <Bell size={28} color={c.muted} strokeWidth={1.7} />
              </View>
              <Txt muted center>
                {tab === 'new' ? t('n_empty_new') : t('n_empty_read')}
              </Txt>
            </View>
          )
        }
      />

      <PeriodPicker visible={periodOpen} onClose={() => setPeriodOpen(false)} period={period} onChange={setPeriod} />
    </Screen>
  );
}

function NoteCard({ note, onPress }: { note: AppNotification; onPress: () => void }) {
  const c = useColors();
  const t = useT();
  const isSub = useSession((s) => s.agent?.role === 'sub');
  const { title, body } = texts(t, note, isSub);
  const [bg, fg, Icon] = look(c, note.kind);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${note.read ? '' : `${t('n_new')}. `}${title}. ${body}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: c.card }, pressed && { opacity: 0.7 }]}
    >
      <View>
        <View style={[styles.icon, { backgroundColor: bg }]}>
          <Icon size={20} color={fg} strokeWidth={2} />
        </View>
        {!note.read ? <View style={[styles.unreadDot, { backgroundColor: c.red, borderColor: c.card }]} /> : null}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={styles.cardTop}>
          <Txt w={note.read ? 's' : 'b'} size={15} style={{ flex: 1 }} numberOfLines={2}>
            {title}
          </Txt>
          <Txt size={12} muted tabular>
            {time(note.createdAt)}
          </Txt>
        </View>
        <Txt size={13} muted style={{ lineHeight: 19 }}>
          {body}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' },
  underline: { position: 'absolute', left: 24, right: 24, bottom: 0, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  markAll: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', paddingVertical: 8 },
  section: { marginTop: 10, marginBottom: 8, letterSpacing: 0.3 },
  card: { flexDirection: 'row', gap: 12, borderRadius: 16, padding: 14 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  unreadDot: { position: 'absolute', top: -1, right: -1, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  empty: { alignItems: 'center', gap: 12, marginTop: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
