import type { LessonView } from '@ab/schedule';

export interface ScheduleHeadProps {
  /** The shown lessons once the overview loaded; counts stay hidden before. */
  shown: LessonView[] | null;
  onNotice: (notice: string) => void;
}
