import type { OverviewTeacher } from '@ab/schedule';

export interface AwayNoteProps {
  off: Pick<OverviewTeacher['time_off'][number], 'starts_at' | 'ends_at' | 'reason'>;
  /** Beside the teacher the note gives the days; on a day of the board the day says it. */
  daysOf?: Pick<OverviewTeacher, 'tz'> | undefined;
}
