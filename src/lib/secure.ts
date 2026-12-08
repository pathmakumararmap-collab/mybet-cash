import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** SecureStore on phones; AsyncStorage on web, where SecureStore is not available. */
async function setItem(key: string, value: string | null) {
  if (Platform.OS === 'web') {
    if (value === null) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string) {
  if (Platform.OS === 'web') return AsyncStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

const TOKEN = 'mybetcash.token';
const PIN = 'mybetcash.pin';

let memoryToken: string | null = null;

export async function getToken() {
  return memoryToken ?? (await getItem(TOKEN));
}

/** remember=false keeps the token in memory only, so the agent must log in again after closing the app. */
export async function saveToken(token: string | null, remember = true) {
  memoryToken = token;
  await setItem(TOKEN, remember ? token : null);
}

export const getSavedPin = () => (Platform.OS === 'web' ? Promise.resolve(null) : getItem(PIN));
export const savePin = (pin: string | null) => (Platform.OS === 'web' ? Promise.resolve() : setItem(PIN, pin));
