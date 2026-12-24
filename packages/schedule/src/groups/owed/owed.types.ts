import type { LessonStatus } from '@ab/catalog';

export interface SeriesLesson {
  startsAt: Date;
  status: LessonStatus;
}

export interface GroupSeries {
  /** How many lessons the group is sold with; more may stand when some are added beyond it. */
  meetings: number;
  /** Every lesson written for the group, cancelled and moved ones too; empty until it runs. */
  lessons: readonly SeriesLesson[];
}
