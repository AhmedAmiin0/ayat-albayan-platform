import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface FamilyRingProps {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
}
