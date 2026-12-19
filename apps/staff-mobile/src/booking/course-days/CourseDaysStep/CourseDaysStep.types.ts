import type { WeekdayTimePickerProps } from '@ab/mobile-kit';
import type { WeeklyAsk } from '@/booking/course-days/course-days.types';

/** A weekly course's first day, days and times (docs/75): package, course, renewal, change. */
export interface CourseDaysStepProps extends WeeklyAsk {
  /** The first day a lesson may be on: the server's today in tz, or a renewal's courseOpensOn. */
  opens: string;
  /** The plan's days a week; null = any count up to seven. */
  most: number | null;
  /** Sales cannot take a time busy in some week; the admin can and gives a reason at review. */
  blockBusy: boolean;
  /** The course's own time on a change or renewal: its part of the day opens first. */
  usual?: string | null | undefined;
  /** The picked lessons' first starts (UTC), one per weekday: the flows' bodies are unchanged. */
  picks: readonly string[];
  onChange: (picks: string[]) => void;
  onNext: () => void;
}

interface StartField {
  label: string;
  day: string;
  range: { min: string };
  onChange: (day: string) => void;
  note: string;
  testID: string;
}

export interface CourseDaysView {
  start: StartField;
  picker: WeekdayTimePickerProps;
}
