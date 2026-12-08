import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Language = 'en' | 'si';
export type ThemeMode = 'day' | 'night' | 'system';

type SettingsState = {
  language: Language;
  theme: ThemeMode;
  /**
   * Ask for the PIN before every deposit. Off by default so deposits are one tap.
   * Pay outs and sends to Web Management always ask for the PIN.
   */
  depositPin: boolean;
  /** Let the PIN screen use the phone's fingerprint (the PIN is kept in secure storage). */
  biometrics: boolean;
  quickAmounts: number[];
  setLanguage: (l: Language) => void;
  setTheme: (t: ThemeMode) => void;
  setDepositPin: (v: boolean) => void;
  setBiometrics: (v: boolean) => void;
  setQuickAmounts: (v: number[]) => void;
};

export const DEFAULT_QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000];

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'day',
      depositPin: false,
      biometrics: false,
      quickAmounts: DEFAULT_QUICK_AMOUNTS,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setDepositPin: (depositPin) => set({ depositPin }),
      setBiometrics: (biometrics) => set({ biometrics }),
      setQuickAmounts: (quickAmounts) => set({ quickAmounts }),
    }),
    {
      name: 'mybetcash.settings',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      // v0 had "depositConfirm" (a question before the PIN). It is replaced by "depositPin".
      migrate: (saved, version) => {
        const s = (saved ?? {}) as Partial<SettingsState> & { depositConfirm?: boolean };
        if (version < 1) {
          delete s.depositConfirm;
          s.depositPin = false;
        }
        return s as SettingsState;
      },
    },
  ),
);
