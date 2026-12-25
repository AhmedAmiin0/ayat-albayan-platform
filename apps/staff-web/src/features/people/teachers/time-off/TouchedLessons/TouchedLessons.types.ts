import type { TouchedLessons as Touched } from '@ab/shared';
import type { QueryRead } from '@ab/client-core';

/** What the person is about to do with the days: both leave every lesson as it is. */
export type DaysAct = 'saving' | 'deleting';

export interface TouchedLessonsProps {
  read: QueryRead<Touched>;
  act: DaysAct;
  /** The teacher's zone, in which the days are; absent, the hours are the reader's. */
  tz?: string | undefined;
}
