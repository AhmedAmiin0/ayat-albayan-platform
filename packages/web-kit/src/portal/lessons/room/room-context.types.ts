import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface RoomLesson {
  lesson: PortalLesson;
  student: PortalStudent;
}
