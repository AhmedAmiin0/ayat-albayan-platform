import type { LessonView } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import type { LessonStatusText } from '@/core/ui/feedback/lesson-status';

/** What the week and month draw of a lesson: every role's lessons have these. */
export interface CalendarLesson extends Pick<
  LessonView,
  'id' | 'starts_at' | 'ends_at' | 'status' | 'given_to_stand_in'
> {
  students: readonly { name: string }[];
}

export interface CalendarWords<L> {
  tz: string;
  cycle: ClockCycle;
  status: Pick<LessonStatusText, 'label' | 'look'>;
  teacher: (lesson: L) => string;
}
