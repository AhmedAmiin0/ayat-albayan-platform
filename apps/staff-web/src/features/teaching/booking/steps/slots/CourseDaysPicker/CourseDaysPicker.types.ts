import type { DayPick } from '@ab/schedule';
import type { PrefilledPick } from '@ab/shared';
import type { WeekdayTimePickerProps } from '@ab/web-kit';

/** What the picker hands back: the week plan the booking and change bodies are made from. */
export interface CoursePlan {
  /** Each day's first lesson (instants); [] until every picked day has a time. */
  picks: string[];
  /** The same days with their own course-zone times: dayTimesKeeping keeps them. */
  prefilled: PrefilledPick[];
}

export interface CourseDaysFrame {
  /** The course zone (the family's), where every day keeps its wall time. */
  tz: string;
  lessonsTotal: number;
  /** The plan's days a week; null = any number of days. */
  perWeek: number | null;
  /** A renewal opens after the previous course (courseOpensOn); else the server's today. */
  earliest?: string | undefined;
  /** The start date offered while nothing is picked; never before the earliest day. */
  opensOn?: string | undefined;
  /** The course's time on a change or renewal (docs/75 call 3), else null. */
  usual: string | null;
}

/** GET …/weekly-slots' own fields; the zone, start and weeks come from the frame. */
export interface WeeklyAsk {
  teacherId: string;
  durationMin: number;
  studentIds: readonly string[];
  /** A change: the course's own lessons never clash with it. */
  excludeCourse?: string | undefined;
}

export interface CourseDaysPickerProps {
  /** The current plan (the draft's picks and their day times). */
  plan: CoursePlan;
  onPlan: (plan: CoursePlan) => void;
  frame: CourseDaysFrame;
  ask: WeeklyAsk;
}

export interface PickerState {
  startsOn: string;
  days: DayPick[];
}

export interface CourseDaysPickerView {
  start: {
    value: string;
    min: string;
    hint: string;
    onChange: (value: string) => void;
  };
  picker: WeekdayTimePickerProps;
}
