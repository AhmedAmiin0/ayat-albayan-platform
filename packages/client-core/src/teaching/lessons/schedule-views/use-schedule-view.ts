import { useStore } from 'zustand';
import type { SavedScheduleView } from './schedule-views.schemas';
import type { ScheduleViewStore } from './schedule-views.types';

/** One saved field; a screen re-renders only when that field changes. */
export const useScheduleView = <K extends keyof SavedScheduleView>(
  store: ScheduleViewStore,
  key: K,
): SavedScheduleView[K] => useStore(store, (s) => s[key]);
