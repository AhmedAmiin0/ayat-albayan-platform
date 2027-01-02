import type { StatusStyle } from '@ab/money';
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

/** The viewer's own word for a lesson, in place of its status. */
export type OwnWord<L> = (lesson: L) => (StatusStyle & { label: string }) | null;

export interface CalendarWords<L> {
  tz: string;
  cycle: ClockCycle;
  status: Pick<LessonStatusText, 'label' | 'look'>;
  teacher: (lesson: L) => string;
  word?: OwnWord<L> | undefined;
}
