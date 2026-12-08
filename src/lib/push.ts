import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/api';

/** Android channel for money alerts (withdrawal requests, top-ups, commission). */
export const PUSH_CHANNEL = 'money';
const TOKEN_KEY = 'mybetcash.pushToken';

export type PushState = 'on' | 'off' | 'unsupported';

/**
 * Push works only in the installed APK: not on web, not in Expo Go (Android push was removed from
 * Expo Go in SDK 53) and not on emulators. Everywhere else the bell still works when the app is open.
 */
export function pushSupported() {
  return Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Device.isDevice;
}

function projectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

/** Called once at start: how alerts look while the app is open, and the Android channel. */
export function setupNotifications() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(PUSH_CHANNEL, {
      name: 'Money alerts',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#6E1430',
    }).catch(() => {});
  }
}

export async function getPushState(): Promise<PushState> {
  if (!pushSupported() || !projectId()) return 'unsupported';
  const perm = await Notifications.getPermissionsAsync();
  return perm.granted ? 'on' : 'off';
}

/**
 * Asks for permission (Android 13+ shows a prompt once), gets this phone's push token and
 * sends it to the server, which uses it for this agent's alerts.
 */
export async function registerForPush(): Promise<PushState> {
  const id = projectId();
  if (!pushSupported() || !id) return 'unsupported';
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'off';
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  await api.registerPush({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android', deviceName: Device.modelName ?? undefined });
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return 'on';
}

/** On log out: stop alerts for this agent on this phone. */
export async function unregisterPush() {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await AsyncStorage.removeItem(TOKEN_KEY);
  await api.unregisterPush(token).catch(() => {});
}
