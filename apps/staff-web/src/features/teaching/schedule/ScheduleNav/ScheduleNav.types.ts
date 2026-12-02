import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';

export interface ScheduleNavProps {
  search: ScheduleSearch;
  /** Today's date in the viewer's zone. */
  today: string;
  onSearch: (patch: Partial<ScheduleSearch>) => void;
}

export type View = 'day' | 'week';

/** The dates the navigation reads: today, this week's Saturday and the day and week shown. */
export interface NavDates {
  today: string;
  thisWeek: string;
  day: string;
  week: string;
}

export interface ViewNav {
  atToday: (d: NavDates) => boolean;
  label: (d: NavDates) => string;
  step: (d: NavDates, n: number) => Partial<ScheduleSearch>;
  /** The search that opens this view from the other one. */
  open: (d: NavDates) => Partial<ScheduleSearch>;
  prev: string;
  now: string;
  next: string;
}
