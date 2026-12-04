import type { SalesScheduleLesson } from '@ab/shared';

export interface SalesLessonRowProps {
  lesson: SalesScheduleLesson;
  /** Opens the lesson details, where every action lives. */
  onOpen?: (lesson: SalesScheduleLesson) => void;
  /** A list over several days: the day and time go in the row's spoken name too. */
  dated?: boolean;
  /** A status filter is picked so every row shares it; only the running state still shows. */
  hideStatus?: boolean;
}

export interface RowWord {
  word: string;
  tone: string;
}
