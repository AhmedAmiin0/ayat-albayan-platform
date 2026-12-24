import type { WeekLesson } from '@ab/client-core';
import type { ClockOptions } from '@ab/time';

export interface ScheduleRowProps {
  entry: WeekLesson;
  /** The viewer's clock: its cycle and locale; the row shows the student's zone. */
  clock: ClockOptions;
  now: Date;
}
