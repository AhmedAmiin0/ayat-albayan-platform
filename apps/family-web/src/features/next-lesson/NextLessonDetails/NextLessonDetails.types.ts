import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface NextLessonDetailsProps {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
  open: boolean;
  full?: boolean;
  /** The guardian's answer buttons under the lesson (LessonOptionsBar). */
  answers?: boolean | undefined;
}

export type Shown = Pick<NextLessonDetailsProps, 'lesson' | 'now' | 'open'> & { full: boolean };
