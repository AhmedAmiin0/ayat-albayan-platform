import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface Props {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
}
