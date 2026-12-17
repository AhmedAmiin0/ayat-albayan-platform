import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
  lesson: PortalLesson;
  /** The page's tick: the same clock the lesson card and its options read. */
  now: Date;
}

/** What the family is told once a request or a withdraw lands. */
export type Said = string | null;
