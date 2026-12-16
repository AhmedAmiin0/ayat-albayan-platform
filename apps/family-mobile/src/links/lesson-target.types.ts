/** One child and the lessons it holds: upcoming ones and those with a sent report. */
export interface OwnerChild {
  studentId: string;
  lessonIds: readonly string[];
}

export interface LessonTargetInput {
  lessonId: string;
  /** The login's students; undefined while /portal/me loads. */
  studentIds: readonly string[] | undefined;
  /** Read only for two or more children. */
  children: readonly OwnerChild[];
  /** A child's read is still on its way. */
  pending: boolean;
  /** A read failed with nothing cached (offline, a server error): no answer is not a miss. */
  failed: boolean;
}

export type LessonTarget =
  | { phase: 'loading' }
  | { phase: 'invalid' }
  | { phase: 'failed' }
  | { phase: 'open'; href: string };
