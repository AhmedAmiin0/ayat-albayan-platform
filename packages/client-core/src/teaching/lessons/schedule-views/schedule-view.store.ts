import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { quietStorage } from '../../../core/storage';
import { savedScheduleViewSchema, type SavedScheduleView } from './schedule-views.schemas';
import type { ScheduleViewState, ScheduleViewStore } from './schedule-views.types';

const DEFAULTS: SavedScheduleView = { period: 'day', dayStyle: 'detailed', weekStyle: 'calendar' };

const merge = (saved: unknown, current: ScheduleViewState): ScheduleViewState => {
  const parsed = savedScheduleViewSchema.safeParse(saved);
  return parsed.success ? { ...current, ...parsed.data } : current;
};

/**
 * The schedule's period and styles, per device and per screen (`name`, e.g.
 * `ab.schedule.admin`): the day and the detailed agenda until switched.
 */
export function createScheduleView(storage: StateStorage, name: string): ScheduleViewStore {
  return createStore<ScheduleViewState>()(
    persist(
      (set) => ({
        ...DEFAULTS,
        setPeriod: (period) => set({ period }),
        setDayStyle: (dayStyle) => set({ dayStyle }),
        setWeekStyle: (weekStyle) => set({ weekStyle }),
      }),
      {
        name,
        version: 1,
        storage: createJSONStorage<SavedScheduleView>(() => quietStorage(storage)),
        partialize: ({ period, dayStyle, weekStyle }) => ({ period, dayStyle, weekStyle }),
        merge,
      },
    ),
  );
}
