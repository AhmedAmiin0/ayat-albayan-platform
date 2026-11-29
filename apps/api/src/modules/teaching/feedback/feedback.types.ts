import type { Tables, TablesUpdate } from '@ab/db';
import type { Attendance, FeedbackKind, LessonStatus } from '@ab/catalog';

export type FeedbackRow = Tables<'lesson_feedback'>;

export type Answer = Required<
  Pick<TablesUpdate<'lesson_feedback'>, 'rating' | 'recommend' | 'contact_phone' | 'submitted_at'>
> &
  Pick<TablesUpdate<'lesson_feedback'>, 'note'>;

/** What the feedback request needs to know about one student on one lesson. */
export interface RequestContext {
  lessonStatus: LessonStatus;
  /** This student's own attendance on the lesson (null until an outcome is recorded). */
  attendance: Attendance | null;
  teacher: { id: string; name: string };
  /** The lesson's rule is the free trial. */
  kind: FeedbackKind;
  student: { id: string; name: string };
  guardian: { id: string; phone: string };
}

/** The public page's view of a row: only these three leave the API. */
export interface PublicContext {
  row: FeedbackRow;
  teacherName: string;
  guardianPhone: string;
}
