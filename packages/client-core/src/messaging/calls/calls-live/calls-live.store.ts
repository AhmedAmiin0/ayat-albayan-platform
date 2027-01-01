import { createStore } from 'zustand/vanilla';
import type { CallsLive } from './calls-live.types';

export const callsLive = createStore<CallsLive>()((set) => ({
  subscribed: false,
  setSubscribed: (subscribed) => set({ subscribed }),
}));
