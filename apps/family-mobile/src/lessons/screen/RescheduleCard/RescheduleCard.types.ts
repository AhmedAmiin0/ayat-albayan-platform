import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface RescheduleCardProps {
  lesson: PortalLesson;
  student: PortalStudent;
  /** The card's tick: the same clock the lesson card and its options read. */
  now: Date;
}

/** The asked start and its withdraw, or the way to ask; a sent notice above either. */
export interface AskInput {
  startsAt: string;
  note: string;
}
