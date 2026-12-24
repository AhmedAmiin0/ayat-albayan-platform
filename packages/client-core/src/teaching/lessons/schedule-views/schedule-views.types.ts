import type { DayLayout, DayLines, HourRange, SchedulePeriod } from '@ab/schedule';
import type { Mutate, StoreApi } from 'zustand/vanilla';
import type { DayStyle, SavedScheduleView, WeekStyle } from './schedule-views.schemas';

export interface ScheduleViewState extends SavedScheduleView {
  setPeriod: (period: SchedulePeriod) => void;
  setDayStyle: (style: DayStyle) => void;
  setWeekStyle: (style: WeekStyle) => void;
}

/** The view choice with its saved-state controls (rehydrate after a cold start). */
export type ScheduleViewStore = Mutate<
  StoreApi<ScheduleViewState>,
  [['zustand/persist', SavedScheduleView]]
>;

/** A week (or any days) ready to draw: blocks per day, the hours, now and where to scroll. */
export interface WeekGridView<L> {
  days: DayLayout<L>[];
  hours: HourRange;
  now: { date: string; minute: number } | null;
  /** The first wall minute to show at the top. */
  scrollTo: number;
}

/** One cell of the month: its date, whether it is in the month or today, and its lines. */
export interface ScheduleMonthDay<L> extends DayLines<L> {
  date: string;
  inMonth: boolean;
  today: boolean;
}
