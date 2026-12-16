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
}

export type LessonTarget =
  | { phase: 'loading' }
  | { phase: 'invalid' }
  | { phase: 'open'; href: string };
