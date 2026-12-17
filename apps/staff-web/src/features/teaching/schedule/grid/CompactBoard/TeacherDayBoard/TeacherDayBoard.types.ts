import type { ReactNode } from 'react';

/** What the board reads of a lesson: the admin's LessonView or the sales schedule's lesson. */
export interface DayLesson {
  id: string;
  teacher: { id: string; display_name_ar: string; display_name_en?: string | null };
}

export interface TeacherDay<L extends DayLesson> {
  teacher: L['teacher'];
  lessons: L[];
}

export interface TeacherDayBoardProps<L extends DayLesson> {
  lessons: readonly L[];
  /** One lesson's `<li>`; the board keys it. */
  children: (lesson: L) => ReactNode;
}
