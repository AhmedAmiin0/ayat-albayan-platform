import type { LessonView } from '@ab/schedule';

/** What a calendar entry reads from any lesson: the admin's, the month's, sales' or hers. */
export interface EntryLesson extends Pick<
  LessonView,
  'starts_at' | 'status' | 'given_to_stand_in'
> {
  students: readonly { name: string }[];
}

/** A lesson both calendars draw: its span, its entry words and its teacher's names. */
export interface CalendarLesson extends EntryLesson {
  id: string;
  ends_at: string;
  teacher: { display_name_ar: string; display_name_en?: string | null | undefined };
}
