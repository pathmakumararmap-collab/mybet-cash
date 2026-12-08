import * as Updates from 'expo-updates';
import { CircleArrowDown, RotateCw } from 'lucide-react-native';
import { ReactNode, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { AppRelease } from '@/api';
import { useT } from '@/i18n';
import { checkNative, downloadAndInstall, otaAvailable, restartToApply, UpdateError } from '@/lib/appUpdate';
import { useAppUpdate } from '@/store/appUpdate';
import { useColors } from '@/theme/colors';

import { Sheet } from './Sheet';
import { Button, Screen, Txt } from './ui';

/**
 * Wraps the whole app. On start and whenever the app comes back to the front, it asks the server
 * for the newest APK. A required update replaces every screen (even login) until it's installed;
 * an optional one shows a sheet the agent can postpone.
 */
export function UpdateGate({ children }: { children: ReactNode }) {
  const release = useAppUpdate((s) => s.release);
  const required = useAppUpdate((s) => s.required);
  const hide = useAppUpdate((s) => s.hide);

  useEffect(() => {
    let postponed: number | null = null;
    const check = () =>
      checkNative()
        .then((r) => {
          if (r.kind === 'none') return;
          // "Later" hides an optional update until the next build is published.
          if (r.kind === 'optional' && postponed === r.release.versionCode) return;
          useAppUpdate.getState().show(r.release, r.kind === 'required');
        })
        .catch(() => {});
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    const unsub = useAppUpdate.subscribe((s, prev) => {
      if (!s.release && prev.release && !prev.required) postponed = prev.release.versionCode;
    });
    return () => {
      sub.remove();
      unsub();
    };
  }, []);

  if (release && required) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}>
          <NativeUpdate release={release} required />
        </ScrollView>
      </Screen>
    );
  }
  return (
    <>
      {children}
      <Sheet visible={!!release} onClose={hide}>
        {release ? <NativeUpdate release={release} onLater={hide} /> : null}
      </Sheet>
    </>
  );
}

function NativeUpdate({ release, required, onLater }: { release: AppRelease; required?: boolean; onLater?: () => void }) {
  const c = useColors();
  const t = useT();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    setProgress(0);
    try {
      await downloadAndInstall(release, setProgress);
    } catch (e) {
      const reason = e instanceof UpdateError ? e.reason : 'download';
      setError(t(reason === 'checksum' ? 'upd_err_checksum' : reason === 'install' ? 'upd_err_install' : 'upd_err_download'));
    } finally {
      setProgress(null);
    }
  };

  const mb = release.sizeBytes ? (release.sizeBytes / 1_048_576).toFixed(1) : null;
  const pct = progress !== null && progress >= 0 ? Math.round(progress * 100) : null;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={[styles.icon, { backgroundColor: c.brand }]}>
          <CircleArrowDown size={38} color={c.onBrand} strokeWidth={2} />
        </View>
        <Txt w="b" size={18} center accessibilityRole="header">
          {required ? t('upd_required_title') : t('upd_new_title')}
        </Txt>
        <Txt muted center style={{ lineHeight: 21 }}>
          {required ? t('upd_required_body', { v: release.versionName }) : t('upd_body', { v: release.versionName })}
        </Txt>
        {mb ? (
          <Txt size={12} muted tabular>
            {t('upd_size', { mb })}
          </Txt>
        ) : null}
      </View>
      {release.notes ? (
        <View style={[styles.notes, { backgroundColor: c.bg }]}>
          <Txt size={13} style={{ lineHeight: 19 }}>
            {release.notes}
          </Txt>
        </View>
      ) : null}
      {progress !== null ? (
        <View style={{ gap: 6 }}>
          <View style={[styles.bar, { backgroundColor: c.subtle }]}>
            <View style={{ width: `${pct ?? 30}%`, height: '100%', borderRadius: 999, backgroundColor: c.brand }} />
          </View>
          <Txt size={12} muted center tabular accessibilityLiveRegion="polite">
            {pct !== null ? t('upd_downloading', { p: pct }) : t('upd_downloading_unknown')}
          </Txt>
        </View>
      ) : null}
      {error ? (
        <Txt size={13} color={c.red} center accessibilityLiveRegion="assertive">
          {error}
        </Txt>
      ) : null}
      <Txt size={12} muted center style={{ lineHeight: 18 }}>
        {t('upd_android_note')}
      </Txt>
      <Button title={t('upd_now')} onPress={start} loading={progress !== null} />
      {!required && onLater ? <Button variant="outline" title={t('upd_later')} onPress={onLater} disabled={progress !== null} /> : null}
    </View>
  );
}

/**
 * On Home: an OTA update downloaded in the background (on app start) is waiting.
 * The agent chooses when to restart, so it never interrupts a deposit.
 */
export function OtaBanner() {
  if (!otaAvailable) return null;
  return <OtaBannerInner />;
}

function OtaBannerInner() {
  const c = useColors();
  const t = useT();
  const { isUpdatePending } = Updates.useUpdates();
  if (!isUpdatePending) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => restartToApply().catch(() => {})}
      style={[styles.banner, { backgroundColor: c.brandSoft }]}
    >
      <RotateCw size={20} color={c.brandText} strokeWidth={2} />
      <View style={{ flex: 1 }}>
        <Txt w="b" size={14} color={c.brandText}>
          {t('upd_banner')}
        </Txt>
        <Txt size={12} color={c.brandText}>
          {t('upd_banner_sub')}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: { width: 76, height: 76, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  notes: { borderRadius: 14, padding: 12 },
  bar: { height: 8, borderRadius: 999, overflow: 'hidden' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
});
