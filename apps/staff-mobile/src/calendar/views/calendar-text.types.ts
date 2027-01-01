import type { LessonStatus } from '@ab/catalog';
import type { ClockCycle } from '@ab/time';
import type { LessonStatusText } from '@/core/ui/feedback/lesson-status';

/** What the week and month draw of a lesson: every role's lessons have these. */
export interface CalendarLesson {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  students: readonly { name: string }[];
}

export interface CalendarWords<L> {
  tz: string;
  cycle: ClockCycle;
  status: Pick<LessonStatusText, 'label' | 'look'>;
  teacher: (lesson: L) => string;
}
