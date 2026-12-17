import type { RunningLessonView } from '@ab/client-core';
import type { ClockOptions } from '@ab/time';

export interface RunningBannerProps {
  view: RunningLessonView;
  /** The viewer's clock. */
  clock: ClockOptions;
  studentId: string;
}
