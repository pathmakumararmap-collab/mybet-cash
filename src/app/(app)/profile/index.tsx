import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Copy,
  Globe,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  LucideIcon,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Option } from '@/components/PeriodPicker';
import { Sheet } from '@/components/Sheet';
import { Avatar, Badge, Button, Card, Header, IconButton, Screen, Txt } from '@/components/ui';
import { useT } from '@/i18n';
import { checkNative, fetchOta, nativeAvailable, otaAvailable, restartToApply, versionLabel } from '@/lib/appUpdate';
import { ask, notify } from '@/lib/dialog';
import { whole } from '@/lib/format';
import { go } from '@/lib/nav';
import { getPushState, PushState, registerForPush } from '@/lib/push';
import { useAppUpdate } from '@/store/appUpdate';
import { useSession } from '@/store/session';
import { Language, ThemeMode, useSettings } from '@/store/settings';
import { useColors } from '@/theme/colors';

export default function Profile() {
  const c = useColors();
  const t = useT();
  const agent = useSession((s) => s.agent);
  const signOut = useSession((s) => s.signOut);
  const settings = useSettings();
  const [sheet, setSheet] = useState<'language' | 'theme' | 'update' | null>(null);
  const [copied, setCopied] = useState(false);
  const [push, setPush] = useState<PushState | null>(null);
  const [upd, setUpd] = useState<'idle' | 'checking' | 'latest' | 'ready' | 'error'>('idle');
  const version = versionLabel();

  useEffect(() => {
    getPushState()
      .then(setPush)
      .catch(() => setPush('unsupported'));
  }, []);

  if (!agent) return null;

  const turnOnPush = async () => {
    if (push !== 'off') return;
    const next = await registerForPush().catch(() => 'off' as const);
    setPush(next);
    // Android won't ask again after "Don't allow": open the app's settings instead.
    if (next === 'off') Linking.openSettings().catch(() => {});
  };

  const checkUpdates = async () => {
    setUpd('checking');
    try {
      const native = await checkNative();
      if (native.kind !== 'none') {
        setSheet(null);
        setUpd('idle');
        useAppUpdate.getState().show(native.release, native.kind === 'required');
        return;
      }
      setUpd((await fetchOta()) ? 'ready' : 'latest');
    } catch {
      setUpd('error');
    }
  };

  const copyAddress = async () => {
    await Clipboard.setStringAsync(`${agent.address.title}, ${agent.address.line}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const logout = async () => {
    if (!(await ask(t('logout'), t('logout_confirm'), t('logout'), t('cancel')))) return;
    await signOut();
    router.replace('/login');
  };

  const themeName = { day: t('t_day'), night: t('t_night'), system: t('t_system') }[settings.theme];

  return (
    <Screen>
      <Header title={t('profile_title')} back />
      <ScrollView contentContainerStyle={styles.body}>
        <Card style={styles.agent}>
          <Avatar name={agent.name} size={50} solid />
          <View style={{ flex: 1, gap: 3 }}>
            <Txt w="b" size={16}>
              {agent.name}
            </Txt>
            <Txt size={13} muted tabular>
              {t('epos_id')} {agent.eposId} ·{' '}
              {agent.role === 'master' ? t('sub_agents', { n: agent.subAgentCount ?? 0 }) : t('your_master', { id: agent.masterEposId ?? '' })}
            </Txt>
          </View>
          <Badge label={agent.role === 'master' ? t('role_master') : t('role_sub')} />
        </Card>

        <Card style={{ gap: 8 }}>
          <Txt w="b" size={12} muted style={{ letterSpacing: 0.4 }}>
            {t('withdrawal_address')}
          </Txt>
          <View style={styles.addressRow}>
            <MapPin size={24} color={c.brandText} strokeWidth={1.9} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt w="b" size={15}>
                {agent.address.title}
              </Txt>
              <Txt size={12} muted>
                {agent.address.line}
              </Txt>
            </View>
            <IconButton label={t('copy_address')} onPress={copyAddress} style={{ backgroundColor: c.bg }}>
              <Copy size={20} color={c.text} strokeWidth={1.9} />
            </IconButton>
          </View>
          <Txt size={12} color={copied ? c.greenStrong : c.muted} accessibilityLiveRegion="polite">
            {copied ? t('copied') : t('address_help')}
          </Txt>
        </Card>

        <Txt w="b" size={17} style={{ marginTop: 8 }} accessibilityRole="header">
          {t('settings')}
        </Txt>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
          <Item
            icon={ShieldCheck}
            label={t('s_verification')}
            sub={agent.verified ? t('verified') : t('not_verified')}
            subColor={agent.verified ? c.greenStrong : undefined}
            onPress={() => notify(t('s_verification'), agent.verified ? t('verified') : t('not_verified'))}
          />
          <Item icon={Globe} label={t('s_language')} sub={settings.language === 'en' ? 'English' : 'සිංහල'} onPress={() => setSheet('language')} />
          <Item icon={Sun} label={t('s_theme')} sub={themeName} onPress={() => setSheet('theme')} />
          <Item
            icon={Lock}
            label={t('s_deposit_pin')}
            sub={settings.depositPin ? t('deposit_pin_on') : t('deposit_pin_off')}
            right={
              <Switch
                value={settings.depositPin}
                onValueChange={settings.setDepositPin}
                accessibilityLabel={t('s_deposit_pin')}
                trackColor={{ true: c.brand, false: c.border }}
                thumbColor="#FFFFFF"
              />
            }
          />
          <Item icon={KeyRound} label={t('s_security')} sub={t('security_sub')} onPress={() => go('/profile/security')} />
          <Item icon={LayoutGrid} label={t('s_app_icon')} sub={t('app_icon_sub')} onPress={() => notify(t('s_app_icon'), t('app_icon_msg'))} />
          <Item icon={Zap} label={t('s_quick')} sub={settings.quickAmounts.map(whole).join(' · ')} onPress={() => go('/profile/quick-amounts')} />
          <Item
            icon={Bell}
            label={t('s_notifications')}
            sub={push === 'on' ? t('push_on') : push === 'off' ? t('push_off') : t('push_unsupported')}
            subColor={push === 'off' ? c.red : undefined}
            onPress={push === 'off' ? turnOnPush : undefined}
          />
          <Item
            icon={RefreshCw}
            label={t('s_update')}
            sub={version}
            onPress={() => {
              setUpd('idle');
              setSheet('update');
            }}
          />
          <Item icon={LogOut} label={t('logout')} danger onPress={logout} last />
        </Card>
      </ScrollView>

      <Sheet visible={sheet === 'language'} onClose={() => setSheet(null)} title={t('s_language')}>
        {(
          [
            ['en', 'English'],
            ['si', 'සිංහල'],
          ] as [Language, string][]
        ).map(([key, label]) => (
          <Option
            key={key}
            label={label}
            selected={settings.language === key}
            onPress={() => {
              settings.setLanguage(key);
              setSheet(null);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={sheet === 'theme'} onClose={() => setSheet(null)} title={t('s_theme')}>
        {(
          [
            ['day', t('t_day')],
            ['night', t('t_night')],
            ['system', t('t_system')],
          ] as [ThemeMode, string][]
        ).map(([key, label]) => (
          <Option
            key={key}
            label={label}
            selected={settings.theme === key}
            onPress={() => {
              settings.setTheme(key);
              setSheet(null);
            }}
          />
        ))}
      </Sheet>

      <Sheet visible={sheet === 'update'} onClose={() => setSheet(null)}>
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
          <View style={[styles.updateIcon, { backgroundColor: c.brand }]}>
            <RefreshCw size={40} color={c.onBrand} strokeWidth={2} />
          </View>
          <Txt w="b" size={18}>
            {t('s_update')}
          </Txt>
          <Txt muted center tabular>
            {version}
          </Txt>
          <Txt
            size={13}
            center
            color={upd === 'error' ? c.red : upd === 'ready' ? c.greenStrong : c.muted}
            style={{ lineHeight: 19 }}
            accessibilityLiveRegion="polite"
          >
            {!otaAvailable && !nativeAvailable
              ? t('upd_unsupported')
              : upd === 'latest'
                ? t('upd_latest')
                : upd === 'ready'
                  ? t('upd_ota_ready')
                  : upd === 'error'
                    ? t('upd_err_download')
                    : t('upd_hint')}
          </Txt>
        </View>
        {upd === 'ready' ? (
          <Button title={t('upd_restart')} onPress={() => restartToApply().catch(() => {})} style={{ marginTop: 8 }} />
        ) : otaAvailable || nativeAvailable ? (
          <Button title={t('upd_check')} onPress={checkUpdates} loading={upd === 'checking'} style={{ marginTop: 8 }} />
        ) : null}
        <Button variant="outline" title={t('close')} onPress={() => setSheet(null)} style={{ marginTop: 10 }} />
      </Sheet>
    </Screen>
  );
}

function Item({
  icon: Icon,
  label,
  sub,
  subColor,
  onPress,
  right,
  danger,
  last,
}: {
  icon: LucideIcon;
  label: string;
  sub?: string;
  subColor?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  last?: boolean;
}) {
  const c = useColors();
  const color = danger ? c.red : c.muted;
  const base = [styles.item, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }];
  const content = (
    <>
      <Icon size={22} color={color} strokeWidth={1.8} />
      <View style={{ flex: 1 }}>
        <Txt w={danger ? 'b' : 's'} size={15} color={danger ? c.red : c.text}>
          {label}
        </Txt>
        {sub ? (
          <Txt size={12} color={subColor ?? c.muted} numberOfLines={1}>
            {sub}
          </Txt>
        ) : null}
      </View>
      {right ?? (danger ? null : <ChevronRight size={18} color={c.muted} />)}
    </>
  );
  // Rows with a switch are not buttons themselves; the switch is the control.
  if (!onPress) return <View style={base}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.6 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  agent: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8 },
  updateIcon: { width: 80, height: 80, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
