import type { Tables } from '@ab/db';
import type { AuthUser } from '@/common/auth/verify-token';

/** The columns every reader gets (no card bookkeeping, no creator). */
export type LessonResourceRow = Pick<
  Tables<'lesson_resources'>,
  | 'id'
  | 'lesson_id'
  | 'teacher_id'
  | 'kind'
  | 'title'
  | 'url'
  | 'storage_path'
  | 'mime'
  | 'size_bytes'
  | 'duration_ms'
  | 'created_at'
  | 'deleted_at'
>;

/** A lesson as the gate reads it. */
export type ResourceLesson = Pick<Tables<'lessons'>, 'id' | 'teacher_id'>;

/** What the store says of an uploaded object; null when it is not there. */
export type StoredObject = { size: number; contentType: string } | null;

export interface TeacherCall {
  user: AuthUser;
  lessonId: string;
}

export interface PortalCall extends TeacherCall {
  studentId: string;
}

export interface ResourceCall {
  user: AuthUser;
  resourceId: string;
}

/** Who inserts a resource on which lesson. */
export interface InsertContext {
  lesson: ResourceLesson;
  profileId: string;
}

/** What decides a salesperson's lesson: its rule's lead and its students. */
export interface SalesLessonFacts {
  rule: { created_from_lead_id: string | null } | null;
  lesson_students: { student_id: string }[];
}
