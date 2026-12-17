import type { RunningLessonView } from '@ab/client-core';

export interface Props {
  view: RunningLessonView;
  /** The family's clock for this student. */
  tz: string;
}
