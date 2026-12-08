import { create } from 'zustand';

import type { AppRelease } from '@/api';

/** The native update offered to the agent, shown by <UpdateGate>. */
type AppUpdateState = {
  release: AppRelease | null;
  /** true = this build is below the minimum: the app can't be used until it updates */
  required: boolean;
  show: (release: AppRelease, required: boolean) => void;
  hide: () => void;
};

export const useAppUpdate = create<AppUpdateState>((set) => ({
  release: null,
  required: false,
  show: (release, required) => set({ release, required }),
  hide: () => set({ release: null, required: false }),
}));
