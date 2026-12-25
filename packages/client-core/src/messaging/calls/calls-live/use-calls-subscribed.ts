import { useStore } from 'zustand';
import { callsLive } from './calls-live.store';

export const useCallsSubscribed = (): boolean => useStore(callsLive, (s) => s.subscribed);
