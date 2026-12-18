import type { PageMarkInput } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

/** What the save and read checks need of a lesson. */
export interface PageMarksLesson {
  teacher_id: string;
  student_ids: readonly string[];
}

export interface PageSaveCheck {
  lesson: PageMarksLesson;
  /** The caller's teachers row; null when the login has none. */
  teacherId: string | null;
  studentId: string;
}

export interface PageReadCheck {
  admin: boolean;
  teacherId: string | null;
  lesson: PageMarksLesson;
}

/** One batch as save_page_marks takes it. */
export interface PageMarksBatch {
  key: string;
  lessonId: string;
  studentId: string;
  /** The teacher's auth user (marked_by). */
  by: string;
  marks: readonly PageMarkInput[];
}

export interface PageMarksCall {
  user: AuthUser;
  lessonId: string;
}
