import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { api, AppRelease } from '@/api';

/**
 * Two kinds of updates, both started from inside the app:
 *
 * 1. OTA (expo-updates): screens, text and logic. Downloaded in the background and applied with a
 *    restart. No APK. Only reaches APKs whose native part is the same ("fingerprint" runtime).
 * 2. Native (new APK): needed when native code changes (new native library, Expo SDK upgrade,
 *    permissions). The app downloads the APK, checks its SHA-256 and opens Android's installer,
 *    which updates the app in place. Data and login stay. Android always asks the agent to tap
 *    "Update" (and the first time, to allow installs from Mybet Cash); no app can skip that.
 */

const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** OTA works only in a real build (not Expo Go, not dev, not web) with an update URL set. */
export const otaAvailable = Updates.isEnabled && !__DEV__ && !inExpoGo && Platform.OS !== 'web';

/** In-place APK updates are Android-only and need an installed build (not Expo Go). */
export const nativeAvailable = Platform.OS === 'android' && !inExpoGo;

export function currentVersionCode(): number | null {
  if (!nativeAvailable) return null;
  const n = Number(Application.nativeBuildVersion);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function versionLabel() {
  const name = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '1.0.0';
  const code = currentVersionCode();
  const ota = otaAvailable && Updates.updateId && !Updates.isEmbeddedLaunch ? ` · ${Updates.updateId.slice(0, 8)}` : '';
  return `v${name}${code ? ` (${code})` : ''}${ota}`;
}

export type NativeCheck = { kind: 'none' } | { kind: 'optional' | 'required'; release: AppRelease };

/** Asks the server for the newest APK. "required" = this build is too old to keep using. */
export async function checkNative(): Promise<NativeCheck> {
  const current = currentVersionCode();
  if (current === null) return { kind: 'none' };
  const release = await api.getLatestRelease();
  if (!release.apkUrl || release.versionCode <= current) return { kind: 'none' };
  return { kind: current < release.minVersionCode ? 'required' : 'optional', release };
}

export class UpdateError extends Error {
  constructor(public reason: 'download' | 'checksum' | 'install') {
    super(reason);
  }
}

/**
 * Downloads the APK (progress 0–1, or -1 when the size is unknown), checks it, and opens the
 * Android installer. If the checksum doesn't match, the file is deleted and nothing is installed.
 */
export async function downloadAndInstall(release: AppRelease, onProgress: (p: number) => void) {
  if (!release.sha256) throw new UpdateError('checksum');
  const dest = new File(Paths.cache, `mybet-cash-${release.versionCode}.apk`);
  let file: File;
  try {
    if (dest.exists) dest.delete();
    file = await File.downloadFileAsync(release.apkUrl, dest, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => onProgress(totalBytes > 0 ? bytesWritten / totalBytes : -1),
    });
  } catch {
    throw new UpdateError('download');
  }
  const hash = (await file.digest('SHA-256')).toLowerCase();
  if (hash !== release.sha256.toLowerCase()) {
    file.delete();
    throw new UpdateError('checksum');
  }
  try {
    // FLAG_GRANT_READ_URI_PERMISSION (1): lets the installer read the downloaded file.
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: file.contentUri,
      flags: 1,
      type: 'application/vnd.android.package-archive',
    });
  } catch {
    throw new UpdateError('install');
  }
}

/** Checks for an OTA update and downloads it. true = ready, applied on restart. */
export async function fetchOta(): Promise<boolean> {
  if (!otaAvailable) return false;
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  const fetched = await Updates.fetchUpdateAsync();
  return fetched.isNew;
}

export function restartToApply() {
  return Updates.reloadAsync();
}
