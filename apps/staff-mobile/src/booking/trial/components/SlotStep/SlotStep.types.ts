import type { TextStyle } from 'react-native';
import type { ViewerClock } from '@ab/mobile-kit';
import type { useSlots } from '@/booking/shared/queries';

/** A weekly package: one slot per weekday of the family's zone, each with its own time. */
export interface SlotMulti {
  picks: readonly string[];
  onChange: (picks: string[]) => void;
  onNext: () => void;
  /** Days a week the course needs; next waits for exactly that many. */
  need?: number;
}

export interface SlotStepProps {
  teacherId: string;
  /** The family's zone: the small clock under each viewer's time, and the picks' weekdays. */
  tz: string;
  /** The lesson length the slot must fit. */
  durationMin: number;
  /** One slot (a trial, a makeup): picking it moves on. */
  onPick?: (startsAt: string) => void;
  /** One slot only: a start of the server's fortnight, outside the hours or not. */
  onPickOther?: (startsAt: string, outside: boolean) => void;
  /** Several slots for a package: toggled, then next. */
  multi?: SlotMulti;
  /** The earliest start (an instant), when later than now: a subscription that starts ahead. */
  from?: string;
  /** This course's own lessons of these students are not busy because they move. */
  exclude?: { course: string; studentIds: readonly string[] };
  /** The upcoming trial it moves; its own time is not busy. */
  excludeLessonId?: string;
}

export interface ExcludeParams {
  studentIds?: string;
  excludeCourse?: string;
  excludeLessonId?: string;
}

export type SlotsQuery = ReturnType<typeof useSlots>;

/** One viewer day of free starts (freeSlotDays). */
export interface SlotDayView {
  date: string;
  label: string;
  slots: readonly { starts_at: string }[];
}

export interface SlotStepView {
  viewer: ViewerClock;
  slots: SlotsQuery;
  days: SlotDayView[];
  picks: readonly string[];
  tap: (slot: string) => void;
  /** One slot only, with starts to pick: the «starts on» label. */
  startsOn: boolean;
  /** What «another time» asks the API with. */
  other: { teacherId: string; tz: string; durationMin: number } & ExcludeParams;
  note: TextStyle;
  multi: SlotMulti | undefined;
  tz: string;
}

export interface SlotDayProps {
  day: SlotDayView;
  tz: string;
  viewer: ViewerClock;
  multi: boolean;
  picks: readonly string[];
  onPick: (slot: string) => void;
}
