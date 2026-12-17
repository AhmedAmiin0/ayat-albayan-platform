import type { AuthUser } from '@/common/auth/verify-token';
import type { PortalLessonRow } from '@/modules/people/portal/lessons/portal-lessons.repo';

/** The lesson and the login's student it was found for. */
export interface PortalJoinRow {
  studentId: string;
  lesson: PortalLessonRow;
}

export interface PortalJoinCall {
  user: AuthUser;
  lessonId: string;
}
