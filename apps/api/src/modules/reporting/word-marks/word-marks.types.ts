import type { WordMarkInput } from '@ab/shared/mushaf';
import type { AuthUser } from '@/common/auth/verify-token';

/** What the save and read checks need of a lesson. */
export interface WordMarksLesson {
  teacher_id: string;
  student_ids: readonly string[];
}

export interface SaveCheck {
  lesson: WordMarksLesson;
  /** The caller's teachers row; null when the login has none. */
  teacherId: string | null;
  studentId: string;
}

export interface ReadCheck {
  admin: boolean;
  teacherId: string | null;
  lesson: WordMarksLesson;
}

/** One batch as save_word_marks takes it. */
export interface WordMarksBatch {
  key: string;
  lessonId: string;
  studentId: string;
  /** The teacher's auth user (marked_by). */
  by: string;
  marks: readonly WordMarkInput[];
}

export interface WordMarksCall {
  user: AuthUser;
  lessonId: string;
}
